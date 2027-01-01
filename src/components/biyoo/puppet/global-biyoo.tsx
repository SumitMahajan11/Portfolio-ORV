'use client';

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useBiyooIdleEngine } from './use-biyoo-idle-engine';
import {
  BiyooPuppet,
  type BiyooBubbleAction,
  type BiyooBubbleLink,
} from './biyoo-puppet';
import {
  BIYOO_TOUR_STEPS,
  type BiyooDropProjectId,
  type BiyooDropTarget,
} from './biyoo-brain';
import type { BiyooSectionId } from '../biyooLines';
import type { BiyooQaTailEdge } from './biyoo-qa-modal';
import { identity, projects } from '@/content';

// Lazy-load Q&A modal and matching engine on first open
const BiyooQaModal = dynamic(
  () => import('./biyoo-qa-modal').then((m) => m.BiyooQaModal),
  { ssr: false }
);

const emptySubscribe = () => () => {};
const POSITION_STORAGE_KEY = 'biyoo_position';
const TAP_HINT_STORAGE_KEY = 'biyoo_tap_hint_seen';
const TAP_HINT_DURATION_MS = 4000;
const MOBILE_BREAKPOINT_MAX_WIDTH = 767;
const SAFE_MARGIN_PX = 12;
const MOBILE_SAFE_BOTTOM_PX = 16;
const DRAG_THRESHOLD_PX = 6;
const KEYBOARD_STEP_PX = 24;
const MOBILE_DOUBLE_TAP_WINDOW_MS = 320;
const MOBILE_DOUBLE_TAP_TOLERANCE_PX = 28;
const RAPID_CLICK_WINDOW_MS = 3000;
const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const;

function resolveSectionIdFromHash(hashHref: string): {
  domId: string;
  sectionId: BiyooSectionId;
} {
  const domId = hashHref.replace(/^#/, '');
  if (domId === 'edge-cloud') return { domId, sectionId: 'edge-cloud' };
  if (domId === 'ratify') return { domId, sectionId: 'ratify' };
  if (domId === 'iac-verifier') return { domId, sectionId: 'iac-verifier' };
  if (domId.startsWith('sidequest-') || domId === 'side-quests') {
    return { domId, sectionId: 'side-quests' };
  }
  if (domId === 'skills') return { domId, sectionId: 'skills' };
  if (domId === 'contact') return { domId, sectionId: 'contact' };
  if (domId === 'scenario-select' || domId === 'readers-record') {
    return { domId, sectionId: 'scenarios' };
  }
  return { domId: domId || 'hero-scene', sectionId: 'hero' };
}

export interface BiyooPosition {
  x: number;
  y: number;
}

function readSavedPosition(): BiyooPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(POSITION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.x === 'number' &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.x) &&
      Number.isFinite(parsed.y)
    ) {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeSavedPosition(pos: BiyooPosition | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (pos === null) {
      localStorage.removeItem(POSITION_STORAGE_KEY);
    } else {
      localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(pos));
    }
  } catch {
    // ignore storage errors
  }
}

function readTapHintSeen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(TAP_HINT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markTapHintSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TAP_HINT_STORAGE_KEY, '1');
  } catch {
    // ignore when storage is unavailable
  }
}

interface BoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function getViewportBounds(width: number, height: number, isMobile: boolean) {
  const vw = window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const bottomMargin = isMobile ? MOBILE_SAFE_BOTTOM_PX : SAFE_MARGIN_PX;
  const minX = vw >= width + SAFE_MARGIN_PX * 2 ? SAFE_MARGIN_PX : Math.max(0, (vw - width) / 2);
  const maxX = Math.max(minX, vw - width - SAFE_MARGIN_PX);
  const minY = vh >= height + SAFE_MARGIN_PX + bottomMargin ? SAFE_MARGIN_PX : Math.max(0, (vh - height) / 2);
  const maxY = Math.max(minY, vh - height - bottomMargin);
  return { minX, maxX, minY, maxY };
}

function clampPositionToViewport(
  x: number,
  y: number,
  width: number,
  height: number,
  isMobile = false
): BiyooPosition {
  if (typeof window === 'undefined') return { x, y };
  const { minX, maxX, minY, maxY } = getViewportBounds(width, height, isMobile);
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, x))),
    y: Math.round(Math.max(minY, Math.min(maxY, y))),
  };
}

function collectMobileDropObstacles(): BoxRect[] {
  if (typeof document === 'undefined' || typeof window === 'undefined') return [];
  const vh = window.visualViewport?.height || window.innerHeight;
  const selectors = [
    '#hero-scene a[data-biyoo-point]',
    '#hero-scene ul[aria-label="Verified proof"] li',
    '#sound-permission-prompt',
  ];
  const seen = new Set<Element>();
  const obstacles: BoxRect[] = [];
  for (const sel of selectors) {
    const els = document.querySelectorAll(sel);
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (seen.has(el)) continue;
      seen.add(el);
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1 || r.bottom <= 0 || r.top >= vh) continue;
      obstacles.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  return obstacles;
}

function rectsOverlapWithPad(x: number, y: number, w: number, h: number, obs: BoxRect, pad: number): boolean {
  return (
    x < obs.right + pad &&
    x + w > obs.left - pad &&
    y < obs.bottom + pad &&
    y + h > obs.top - pad
  );
}

function findNearestClearPosition(
  targetX: number,
  targetY: number,
  width: number,
  height: number,
  obstacles: BoxRect[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): BiyooPosition {
  const clampX = (v: number) => Math.round(Math.max(minX, Math.min(maxX, v)));
  const clampY = (v: number) => Math.round(Math.max(minY, Math.min(maxY, v)));
  const cx = clampX(targetX);
  const cy = clampY(targetY);

  const isClear = (x: number, y: number, pad: number) => {
    for (let i = 0; i < obstacles.length; i++) {
      if (rectsOverlapWithPad(x, y, width, height, obstacles[i], pad)) return false;
    }
    return true;
  };

  if (obstacles.length === 0 || isClear(cx, cy, 4)) {
    return { x: cx, y: cy };
  }

  for (const pad of [4, 1, 0]) {
    const candidates: BiyooPosition[] = [{ x: clampX(maxX), y: clampY(maxY) }];
    for (const obs of obstacles) {
      const xs = [cx, clampX(obs.left - width - pad), clampX(obs.right + pad), clampX(obs.left), clampX(obs.right - width)];
      const ys = [cy, clampY(obs.top - height - pad), clampY(obs.bottom + pad), clampY(obs.top), clampY(obs.bottom - height)];
      for (const px of xs) {
        for (const py of ys) {
          candidates.push({ x: px, y: py });
        }
      }
    }
    const step = 12;
    for (let gx = minX; gx <= maxX; gx += step) {
      for (let gy = minY; gy <= maxY; gy += step) {
        candidates.push({ x: Math.round(gx), y: Math.round(gy) });
      }
    }
    // Include exact boundary edges
    for (let gy = minY; gy <= maxY; gy += step) {
      candidates.push({ x: Math.round(maxX), y: Math.round(gy) });
    }
    for (let gx = minX; gx <= maxX; gx += step) {
      candidates.push({ x: Math.round(gx), y: Math.round(maxY) });
    }

    let best: BiyooPosition | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const cand of candidates) {
      if (!isClear(cand.x, cand.y, pad)) continue;
      const dist = Math.hypot(cand.x - cx, cand.y - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = cand;
      }
    }
    if (best) return best;
  }

  return { x: cx, y: cy };
}

function resolveProjectIdFromElement(el: Element): BiyooDropProjectId | null {
  if (el.closest('#sidequest-backtrace') || el.closest('[data-world="backtrace"]')) {
    return 'backtrace';
  }
  if (el.closest('#sidequest-reelclaim')) {
    return 'reelclaim';
  }
  if (el.closest('[data-world="edge-cloud"]') || el.closest('#edge-cloud')) {
    return 'edge-cloud';
  }
  if (el.closest('[data-world="raft"]') || el.closest('#ratify')) {
    return 'ratify';
  }
  if (el.closest('[data-world="z3"]') || el.closest('#iac-verifier')) {
    return 'iac-verifier';
  }
  const sq = el.closest('[data-world="sidequest"]');
  if (sq) {
    const label = (sq.getAttribute('aria-label') || sq.textContent || '').toLowerCase();
    if (label.includes('reelclaim')) return 'reelclaim';
    if (label.includes('backtrace')) return 'backtrace';
  }
  return null;
}

function detectDropTarget(
  rawPuppetRect: { left: number; top: number; right: number; bottom: number },
  containerEl: HTMLElement | null
): BiyooDropTarget {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // 1. Partially off-screen edge check
  const edgeThreshold = 4;
  if (
    rawPuppetRect.left < edgeThreshold ||
    rawPuppetRect.top < edgeThreshold ||
    rawPuppetRect.right > vw - edgeThreshold ||
    rawPuppetRect.bottom > vh - edgeThreshold
  ) {
    return 'edge';
  }

  // 2. Hero name overlap check (#hero-scene h1.hero-name-glow)
  const heroHeading = document.querySelector('#hero-scene h1.hero-name-glow, #hero-scene h1');
  if (heroHeading) {
    const hRect = heroHeading.getBoundingClientRect();
    if (hRect.width > 0 && hRect.height > 0) {
      const ix = Math.max(
        0,
        Math.min(rawPuppetRect.right, hRect.right) - Math.max(rawPuppetRect.left, hRect.left)
      );
      const iy = Math.max(
        0,
        Math.min(rawPuppetRect.bottom, hRect.bottom) - Math.max(rawPuppetRect.top, hRect.top)
      );
      if (ix > 8 && iy > 8) {
        return 'hero-name';
      }
    }
  }

  // 3. Project card / section underneath puppet center
  const cx = Math.max(0, Math.min(vw - 1, (rawPuppetRect.left + rawPuppetRect.right) / 2));
  const cy = Math.max(0, Math.min(vh - 1, (rawPuppetRect.top + rawPuppetRect.bottom) / 2));
  const stack = document.elementsFromPoint(cx, cy);
  for (let i = 0; i < stack.length; i++) {
    const el = stack[i];
    if (containerEl && containerEl.contains(el)) continue;
    const projectId = resolveProjectIdFromElement(el);
    if (projectId) return projectId;
  }

  return null;
}

interface ActiveDragSession {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  lastClientX: number;
  lastClientY: number;
  lastPerfTime: number;
  startContainerRect: DOMRect;
  startPuppetRect: DOMRect;
  isDragging: boolean;
  appliedDx: number;
  appliedDy: number;
  captureEl: HTMLElement;
}

interface QaAnchorState {
  style: React.CSSProperties;
  tailEdge: BiyooQaTailEdge;
  tailOffset: number;
  transformOrigin: string;
}

const DEFAULT_QA_ANCHOR: QaAnchorState = {
  style: {
    right: '16px',
    bottom: '190px',
    width: '340px',
    maxHeight: '420px',
  },
  tailEdge: 'bottom',
  tailOffset: 280,
  transformOrigin: '280px calc(100% + 12px)',
};

export function GlobalBiyoo() {
  const pathname = usePathname();
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [isQaOpen, setIsQaOpen] = useState(false);
  const [hasEverOpened, setHasEverOpened] = useState(false);
  const [position, setPosition] = useState<BiyooPosition | null>(() => readSavedPosition());
  const [restingDodgePos, setRestingDodgePos] = useState<BiyooPosition | null>(null);
  const [tourPosition, setTourPosition] = useState<BiyooPosition | null>(null);
  const [showMeTarget, setShowMeTarget] = useState<{
    domId: string;
    prevPos: BiyooPosition | null;
    pos: BiyooPosition | null;
  } | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(false);
  const [showTapHint, setShowTapHint] = useState<boolean>(false);
  const [anchorMeta, setAnchorMeta] = useState<{
    bubbleSide: 'left' | 'right';
    bubbleVertical: 'top' | 'bottom';
    bubbleDockStyle?: React.CSSProperties;
  }>({ bubbleSide: 'right', bubbleVertical: 'top' });
  const [qaAnchor, setQaAnchor] = useState<QaAnchorState>(DEFAULT_QA_ANCHOR);

  const containerRef = useRef<HTMLElement | null>(null);
  const puppetContainerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<ActiveDragSession | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapHintAttemptedRef = useRef<boolean>(false);
  const showMeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rapidClickTimesRef = useRef<number[]>([]);
  const lastPointerDownRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastMobileTapRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const konamiIdxRef = useRef<number>(0);

  const engine = useBiyooIdleEngine({
    initialIdleScale: 1.0,
    enableQueryScale: false,
    trackIdleSeconds: false,
    enablePageObservers: true,
    enableEyeFollow: true,
    enableSessionGreetings: true,
  });

  // Expose engine to window only when NEXT_PUBLIC_BIYOO_TEST === "1"
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (process.env.NEXT_PUBLIC_BIYOO_TEST === '1') {
        (window as unknown as { __biyooEngine: unknown }).__biyooEngine = engine;
      } else {
        delete (window as unknown as { __biyooEngine?: unknown }).__biyooEngine;
      }
    }
  }, [engine]);

  // Sync Q&A panel open state to body class so sound prompt and other elements can react cleanly
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('biyoo-qa-open', isQaOpen);
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('biyoo-qa-open');
      }
    };
  }, [isQaOpen]);

  const updateAnchorLayout = useCallback(
    (posOverride?: BiyooPosition | null, dx = 0, dy = 0) => {
      if (typeof window === 'undefined' || !containerRef.current) return;
      const vw = window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      const puppetEl = puppetContainerRef.current;
      const cRect = containerRef.current.getBoundingClientRect();
      const pRect = puppetEl ? puppetEl.getBoundingClientRect() : cRect;

      const puppetLeft =
        (posOverride ? posOverride.x + (pRect.left - cRect.left) : pRect.left) + dx;
      const puppetTop =
        (posOverride ? posOverride.y + (pRect.top - cRect.top) : pRect.top) + dy;
      const puppetRight = puppetLeft + pRect.width;
      const containerBottom =
        (posOverride ? posOverride.y + cRect.height : cRect.bottom) + dy;

      const leftSpace = puppetLeft;
      const rightSpace = vw - puppetRight;
      const isActivelyMoved = posOverride !== null || Math.abs(dx) > 1 || Math.abs(dy) > 1;
      let nextBubbleSide: 'left' | 'right' =
        !isActivelyMoved
          ? 'right'
          : rightSpace > leftSpace
          ? 'left'
          : 'right';
      let nextBubbleVertical: 'top' | 'bottom' = puppetTop < 185 ? 'bottom' : 'top';
      let nextBubbleDockStyle: React.CSSProperties | undefined;

      // Compute smart obstacle-free bubble coordinates relative to puppetContainerRef
      if (typeof document !== 'undefined') {
        const interactive = engine.bubbleMode !== 'normal';
        const bubbleEl = puppetEl?.querySelector('[data-testid="biyoo-speech-bubble"]') as HTMLElement | null;
        const measuredRect = bubbleEl ? bubbleEl.getBoundingClientRect() : null;
        const bw = interactive
          ? vw <= 480
            ? Math.min(286, Math.max(200, vw - 86))
            : 232
          : vw <= 480
          ? Math.min(192, Math.max(120, vw - 122))
          : 220;
        const defaultBh = interactive ? (vw <= 480 ? 78 : 110) : 60;
        const bh = measuredRect && measuredRect.height > 20 ? Math.ceil(measuredRect.height) + 2 : defaultBh;

        const clampX = (val: number) => Math.max(8, Math.min(vw - bw - 8, val));
        const clampY = (val: number) => Math.max(58, Math.min(vh - bh - 4, val));

        const controlsLeft = cRect.left < puppetLeft ? cRect.left : puppetLeft;
        const leftAnchorX = Math.min(puppetLeft, controlsLeft) - bw - 8;

        const candidates: Array<{
          x: number;
          y: number;
          side: 'left' | 'right';
          vert: 'top' | 'bottom';
          anchor: 'bottom' | 'top';
        }> = [
          // 1. Above Biyoo (right-aligned)
          { x: clampX(puppetRight - bw), y: puppetTop - bh - 10, side: nextBubbleSide, vert: 'top', anchor: 'bottom' },
          // 2. Above Biyoo lifted clear of card upper edge
          { x: clampX(puppetRight - bw), y: puppetTop - bh - 28, side: nextBubbleSide, vert: 'top', anchor: 'bottom' },
          // 3. Left of Biyoo anchored near viewport bottom (below hero CTAs on 768 & 375)
          {
            x: leftAnchorX,
            y: clampY(vh - bh - 4),
            side: 'right',
            vert: 'bottom',
            anchor: 'bottom',
          },
          // 4. Left-aligned near viewport bottom (useful when Biyoo is away from left-anchor geometry)
          {
            x: 8,
            y: clampY(vh - bh - 4),
            side: nextBubbleSide,
            vert: 'bottom',
            anchor: 'bottom',
          },
          // 5. Right of Biyoo near head/bottom (when Biyoo is near left edge)
          { x: puppetRight + 8, y: clampY(puppetTop - 6), side: 'left', vert: 'top', anchor: 'top' },
          {
            x: puppetRight + 8,
            y: clampY(vh - bh - 6),
            side: 'left',
            vert: 'bottom',
            anchor: 'bottom',
          },
          // 6. Left of Biyoo near head
          { x: leftAnchorX, y: clampY(puppetTop - 6), side: 'right', vert: 'top', anchor: 'top' },
          // 7. Below Biyoo
          { x: clampX(puppetRight - bw), y: puppetTop + pRect.height + 10, side: nextBubbleSide, vert: 'bottom', anchor: 'top' },
        ];

        const proofListEl = vw <= MOBILE_BREAKPOINT_MAX_WIDTH
          ? document.querySelector('#hero-scene ul[aria-label="Verified proof"]')
          : null;
        if (proofListEl) {
          const plRect = proofListEl.getBoundingClientRect();
          if (plRect.top > 80 && plRect.top < vh) {
            candidates.push({
              x: clampX(puppetRight - bw),
              y: clampY(Math.floor(plRect.top) - bh - 6),
              side: nextBubbleSide,
              vert: 'top',
              anchor: 'bottom',
            });
          }
        }

        const obstacles = document.querySelectorAll(
          vw <= MOBILE_BREAKPOINT_MAX_WIDTH
            ? '#hero-scene h1, #hero-scene ul[aria-label="Verified proof"] li, #hero-scene a[data-biyoo-point], #sound-permission-prompt, #contact input:not([type="hidden"]), #contact textarea, #contact button, header a, header button, #scenario-select h3, #scenario-select h4, #scenario-select a, #scenario-select button, #side-quests h3, #side-quests h4, #side-quests a, #side-quests button, #edge-cloud [data-project-actions] a, #edge-cloud [data-project-actions] button, #ratify [data-project-actions] a, #ratify [data-project-actions] button, #iac-verifier [data-project-actions] a, #iac-verifier [data-project-actions] button'
            : '#hero-scene h1, #hero-scene ul[aria-label="Verified proof"] a, #hero-scene a[data-biyoo-point], #contact input:not([type="hidden"]), #contact textarea, #contact button, header a, header button'
        );
        const obsRects: Array<{ left: number; top: number; right: number; bottom: number }> = [];
        for (let i = 0; i < obstacles.length; i++) {
          const el = obstacles[i] as HTMLElement;
          const r = el.getBoundingClientRect();
          if (r.width <= 1 || r.height <= 1 || r.bottom < 0 || r.top > vh) continue;
          obsRects.push(r);
        }

        const scoreCand = (cx: number, cy: number) => {
          const clipX = Math.max(0, 6 - cx) + Math.max(0, cx + bw - (vw - 6));
          const clipY = Math.max(0, 56 - cy) + Math.max(0, cy + bh - (vh - 4));
          const clipPenalty = (clipX + clipY) * 10000;
          let overlapArea = 0;
          for (let i = 0; i < obsRects.length; i++) {
            const or = obsRects[i];
            const ox = Math.max(0, Math.min(cx + bw, or.right) - Math.max(cx, or.left));
            const oy = Math.max(0, Math.min(cy + bh, or.bottom) - Math.max(cy, or.top));
            overlapArea += ox * oy;
          }
          return clipPenalty + overlapArea;
        };

        let best = candidates[0];
        let bestScore = Number.POSITIVE_INFINITY;
        for (const c of candidates) {
          const s = scoreCand(c.x, c.y);
          if (s < bestScore) {
            bestScore = s;
            best = c;
            if (s === 0) break;
          }
        }

        if (bestScore < Number.POSITIVE_INFINITY) {
          const finalX = Math.max(6, Math.min(vw - bw - 6, best.x));
          const finalY = Math.max(56, Math.min(vh - bh - 4, best.y));
          nextBubbleSide = best.side;
          nextBubbleVertical = best.vert;
          const relBottom = puppetTop + pRect.height - (finalY + bh);
          nextBubbleDockStyle =
            best.anchor === 'bottom'
              ? {
                  left: `${Math.round(finalX - puppetLeft)}px`,
                  bottom: `${Math.round(relBottom)}px`,
                  top: 'auto',
                  right: 'auto',
                  maxWidth: `${bw}px`,
                  minWidth: interactive ? `${Math.min(bw, 200)}px` : undefined,
                }
              : {
                  left: `${Math.round(finalX - puppetLeft)}px`,
                  top: `${Math.round(finalY - puppetTop)}px`,
                  bottom: 'auto',
                  right: 'auto',
                  maxWidth: `${bw}px`,
                  minWidth: interactive ? `${Math.min(bw, 200)}px` : undefined,
                };
        }
      }

      setAnchorMeta({
        bubbleSide: nextBubbleSide,
        bubbleVertical: nextBubbleVertical,
        bubbleDockStyle: nextBubbleDockStyle,
      });

      // Compute anchored Q&A panel coordinates so it springs from Biyoo,
      // flips above/below/side near viewport edges, stays strictly below the sticky header,
      // caps its height to available space, never covers Biyoo, and never clips.
      const margin = vw < 360 ? 8 : 12;
      const gap = 14;
      const headerEl =
        typeof document !== 'undefined'
          ? (document.querySelector('header.sticky') as HTMLElement | null)
          : null;
      const headerBottom = headerEl ? Math.max(0, Math.ceil(headerEl.getBoundingClientRect().bottom)) : 0;
      const topSafe = Math.max(margin, headerBottom + 8);
      const bottomSafe = margin;
      const maxViewportH = Math.max(120, vh - topSafe - bottomSafe);
      const desiredMaxH = Math.round(Math.min(480, maxViewportH));

      const panelW = Math.round(vw < 640 ? Math.min(351, vw - margin * 2) : Math.min(360, vw - margin * 2));
      const puppetCenterX = puppetLeft + pRect.width / 2;
      const puppetCenterY = puppetTop + pRect.height / 2;

      const spaceAbove = Math.max(0, puppetTop - topSafe - gap);
      const spaceBelow = Math.max(0, vh - containerBottom - bottomSafe - gap);
      const spaceLeft = Math.max(0, puppetLeft - margin - gap);
      const spaceRight = Math.max(0, vw - puppetRight - margin - gap);

      let nextQaAnchor: QaAnchorState;
      const useSideFallback =
        Math.max(spaceAbove, spaceBelow) < 260 &&
        Math.max(spaceLeft, spaceRight) >= Math.min(panelW, 260);

      if (useSideFallback) {
        const placeOnRight = spaceRight >= spaceLeft;
        const sideW = Math.min(panelW, Math.round(Math.max(240, placeOnRight ? spaceRight : spaceLeft)));
        const qaLeft = placeOnRight
          ? Math.round(Math.min(vw - margin - sideW, puppetRight + gap))
          : Math.round(Math.max(margin, puppetLeft - gap - sideW));
        const maxH = desiredMaxH;
        const qaTop = Math.round(
          Math.max(topSafe, Math.min(vh - bottomSafe - maxH, puppetCenterY - maxH * 0.5))
        );
        const tailOffset = Math.round(
          Math.max(24, Math.min(maxH - 24, puppetCenterY - qaTop))
        );
        const tailEdge: BiyooQaTailEdge = placeOnRight ? 'left' : 'right';
        nextQaAnchor = {
          style: {
            left: `${qaLeft}px`,
            right: 'auto',
            top: `${qaTop}px`,
            bottom: 'auto',
            width: `${sideW}px`,
            maxHeight: `min(${maxH}px, calc(100dvh - ${topSafe + bottomSafe}px))`,
          },
          tailEdge,
          tailOffset,
          transformOrigin:
            tailEdge === 'left'
              ? `-12px ${tailOffset}px`
              : `calc(100% + 12px) ${tailOffset}px`,
        };
      } else {
        const rawQaLeft = rightSpace > leftSpace ? puppetLeft : puppetRight - panelW;
        const qaLeft = Math.round(Math.max(margin, Math.min(vw - panelW - margin, rawQaLeft)));
        const tailOffset = Math.round(
          Math.max(24, Math.min(panelW - 24, puppetCenterX - qaLeft))
        );
        const placeAbove = spaceAbove >= spaceBelow;

        if (placeAbove) {
          const qaBottom = Math.round(vh - puppetTop + gap);
          const maxH = Math.round(Math.min(desiredMaxH, Math.max(0, spaceAbove)));
          nextQaAnchor = {
            style: {
              left: `${qaLeft}px`,
              right: 'auto',
              top: 'auto',
              bottom: `${qaBottom}px`,
              width: `${panelW}px`,
              maxHeight: `min(${maxH}px, calc(100dvh - ${qaBottom + topSafe}px))`,
            },
            tailEdge: 'bottom',
            tailOffset,
            transformOrigin: `${tailOffset}px calc(100% + 12px)`,
          };
        } else {
          const qaTop = Math.round(Math.max(topSafe, containerBottom + gap));
          const availableBelow = Math.max(0, vh - qaTop - bottomSafe);
          const maxH = Math.round(Math.min(desiredMaxH, availableBelow));
          nextQaAnchor = {
            style: {
              left: `${qaLeft}px`,
              right: 'auto',
              top: `${qaTop}px`,
              bottom: 'auto',
              width: `${panelW}px`,
              maxHeight: `min(${maxH}px, calc(100dvh - ${qaTop + bottomSafe}px))`,
            },
            tailEdge: 'top',
            tailOffset,
            transformOrigin: `${tailOffset}px -12px`,
          };
        }
      }

      setQaAnchor((prev) => {
        if (
          prev.tailEdge === nextQaAnchor.tailEdge &&
          prev.tailOffset === nextQaAnchor.tailOffset &&
          prev.style.left === nextQaAnchor.style.left &&
          prev.style.top === nextQaAnchor.style.top &&
          prev.style.bottom === nextQaAnchor.style.bottom &&
          prev.style.width === nextQaAnchor.style.width &&
          prev.style.maxHeight === nextQaAnchor.style.maxHeight
        ) {
          return prev;
        }
        return nextQaAnchor;
      });
    },
    [engine.bubbleMode]
  );

  // Clamp saved position on mount and on viewport resize / orientation change
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;

    const reclamp = () => {
      requestAnimationFrame(() => {
        const cEl = containerRef.current;
        if (!cEl) return;
        const mobile = window.innerWidth <= MOBILE_BREAKPOINT_MAX_WIDTH;
        if (position !== null) {
          const rect = cEl.getBoundingClientRect();
          const clamped = clampPositionToViewport(position.x, position.y, rect.width, rect.height, mobile);
          if (clamped.x !== position.x || clamped.y !== position.y) {
            setPosition(clamped);
            writeSavedPosition(clamped);
            updateAnchorLayout(clamped);
            return;
          }
        }
        updateAnchorLayout(position);
      });
    };

    reclamp();
    window.addEventListener('resize', reclamp);
    window.addEventListener('orientationchange', reclamp);
    window.visualViewport?.addEventListener('resize', reclamp);
    return () => {
      window.removeEventListener('resize', reclamp);
      window.removeEventListener('orientationchange', reclamp);
      window.visualViewport?.removeEventListener('resize', reclamp);
    };
  }, [mounted, position, isQaOpen, updateAnchorLayout]);

  // Escape key cancels active drag
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dragRef.current?.isDragging) {
        e.preventDefault();
        e.stopPropagation();
        const session = dragRef.current;
        dragRef.current = null;
        suppressNextClickRef.current = true;
        if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = setTimeout(() => {
          suppressNextClickRef.current = false;
          suppressTimerRef.current = null;
        }, 200);
        try {
          if (session.captureEl.hasPointerCapture(session.pointerId)) {
            session.captureEl.releasePointerCapture(session.pointerId);
          }
        } catch {
          // ignore
        }
        if (containerRef.current) {
          containerRef.current.style.transform = '';
        }
        engine.cancelGrab();
        updateAnchorLayout(position);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [engine, position, updateAnchorLayout]);

  // Detect mobile <= 767px viewport
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_MAX_WIDTH}px)`);
    const update = () => {
      const mobile = mq.matches || window.innerWidth <= MOBILE_BREAKPOINT_MAX_WIDTH;
      setIsMobileViewport(mobile);
      if (!mobile) {
        setShowTapHint(false);
      }
    };
    update();
    mq.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, [mounted]);

  const dismissTapHint = useCallback(() => {
    if (tapHintTimerRef.current) {
      clearTimeout(tapHintTimerRef.current);
      tapHintTimerRef.current = null;
    }
    setShowTapHint(false);
  }, []);

  // First-visit tap hint on mobile: soft glow ring + "Tap me" once for ~4s, then never again
  useEffect(() => {
    if (!mounted || !isMobileViewport || tapHintAttemptedRef.current) return;
    tapHintAttemptedRef.current = true;
    if (readTapHintSeen()) return;
    markTapHintSeen();
    const showTimer = setTimeout(() => {
      setShowTapHint(true);
    }, 0);
    tapHintTimerRef.current = setTimeout(() => {
      setShowTapHint(false);
      tapHintTimerRef.current = null;
    }, TAP_HINT_DURATION_MS);
    return () => {
      clearTimeout(showTimer);
    };
  }, [mounted, isMobileViewport]);

  // Notify SoundPermissionPrompt of Biyoo bubble visibility on mobile
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('biyoo:bubble-visibility', {
        detail: { visible: Boolean(!isQaOpen && engine.bubbleText) },
      })
    );
  }, [mounted, isQaOpen, engine.bubbleText]);

  const triggerEasterEgg = engine.triggerEasterEgg;

  // Konami code easter egg listener (up up down down left right left right b a)
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const expected = KONAMI_SEQUENCE[konamiIdxRef.current];
      if (key === expected) {
        konamiIdxRef.current += 1;
        if (konamiIdxRef.current === KONAMI_SEQUENCE.length) {
          konamiIdxRef.current = 0;
          triggerEasterEgg('konami');
        }
      } else {
        konamiIdxRef.current = key === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mounted, triggerEasterEgg]);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
      if (tapHintTimerRef.current) clearTimeout(tapHintTimerRef.current);
      if (showMeTimerRef.current) clearTimeout(showMeTimerRef.current);
    };
  }, []);

  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      puppetContainerRef.current = node;
      engine.setPuppetRootRef(node);
    },
    [engine]
  );

  const isDodgeActive =
    mounted &&
    isMobileViewport &&
    position === null &&
    !engine.tourActive &&
    !showMeTarget &&
    !isQaOpen &&
    !engine.isCarried;

  const updateMobileRestingDodge = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !isDodgeActive) {
      setRestingDodgePos((prev) => (prev === null ? prev : null));
      return;
    }

    const vw = window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    if (vw > MOBILE_BREAKPOINT_MAX_WIDTH) {
      setRestingDodgePos((prev) => (prev === null ? prev : null));
      return;
    }

    const w = 72;
    const h = 72;
    const minX = SAFE_MARGIN_PX;
    const maxX = Math.max(minX, vw - w - SAFE_MARGIN_PX);
    const minY = 58; // Keep clear of sticky top bar
    const maxY = Math.max(minY, vh - h - MOBILE_SAFE_BOTTOM_PX);
    const defX = Math.round(maxX);
    const defY = Math.round(maxY);

    const targetSelectors =
      '#scenario-select .scenario-card-item h3, #scenario-select .scenario-card-item h4, #scenario-select .scenario-card-item a, #scenario-select .scenario-card-item button, #side-quests h3, #side-quests h4, #side-quests a, #side-quests button, #edge-cloud [data-project-actions] a, #edge-cloud [data-project-actions] button, #ratify [data-project-actions] a, #ratify [data-project-actions] button, #iac-verifier [data-project-actions] a, #iac-verifier [data-project-actions] button';

    const collectVisible = (sel: string): BoxRect[] => {
      const out: BoxRect[] = [];
      const els = document.querySelectorAll(sel);
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1 || r.bottom <= 0 || r.top >= vh) continue;
        out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      }
      return out;
    };

    const cardRects = collectVisible(targetSelectors);
    if (cardRects.length === 0) {
      setRestingDodgePos((prev) => (prev === null ? prev : null));
      return;
    }

    const overlapSum = (x: number, y: number, rects: BoxRect[], pad: number) => {
      let total = 0;
      for (let i = 0; i < rects.length; i++) {
        const obs = rects[i];
        const ox = Math.max(0, Math.min(x + w, obs.right + pad) - Math.max(x, obs.left - pad));
        const oy = Math.max(0, Math.min(y + h, obs.bottom + pad) - Math.max(y, obs.top - pad));
        total += ox * oy;
      }
      return total;
    };

    const defaultOverlap = overlapSum(defX, defY, cardRects, 6);
    if (defaultOverlap === 0) {
      setRestingDodgePos((prev) => (prev === null ? prev : null));
      return;
    }

    const headerRects = collectVisible('header a, header button, header');
    const clampY = (v: number) => Math.round(Math.max(minY, Math.min(maxY, v)));

    const candidates: BiyooPosition[] = [
      { x: defX, y: minY },
      { x: minX, y: defY },
      { x: minX, y: minY },
    ];
    for (const obs of cardRects) {
      if (rectsOverlapWithPad(defX, defY, w, h, obs, 6)) {
        candidates.push({ x: defX, y: clampY(obs.top - h - 8) });
        candidates.push({ x: defX, y: clampY(obs.bottom + 8) });
      }
    }
    for (let gy = minY; gy <= maxY; gy += 20) {
      candidates.push({ x: defX, y: clampY(gy) });
      candidates.push({ x: minX, y: clampY(gy) });
    }

    let best: BiyooPosition | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const c of candidates) {
      const hOv = overlapSum(c.x, c.y, headerRects, 4);
      const tOv = overlapSum(c.x, c.y, cardRects, 6);
      const dist = Math.hypot(c.x - defX, c.y - defY);
      const score = hOv * 100000 + tOv * 10000 + dist * 0.01;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }

    if (best) {
      setRestingDodgePos((prev) =>
        prev && prev.x === best.x && prev.y === best.y ? prev : best
      );
    }
  }, [isDodgeActive]);

  const effectivePosition = engine.tourActive
    ? tourPosition ?? position
    : showMeTarget?.pos ?? position ?? (isDodgeActive ? restingDodgePos : null);

  useLayoutEffect(() => {
    if (!mounted) return;
    updateAnchorLayout(effectivePosition);
    const raf = requestAnimationFrame(() => {
      updateMobileRestingDodge();
      updateAnchorLayout(effectivePosition);
    });
    const t = setTimeout(() => {
      updateMobileRestingDodge();
      updateAnchorLayout(effectivePosition);
    }, 320);
    const tLate = setTimeout(() => {
      updateMobileRestingDodge();
    }, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      clearTimeout(tLate);
    };
  }, [mounted, effectivePosition, isQaOpen, engine.bubbleKey, engine.bubbleMode, isMobileViewport, updateAnchorLayout, updateMobileRestingDodge]);

  // Re-evaluate resting dodge & smart bubble position on scroll
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        updateMobileRestingDodge();
        if (engine.bubbleText) {
          updateAnchorLayout(effectivePosition);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [mounted, engine.bubbleText, effectivePosition, updateAnchorLayout, updateMobileRestingDodge]);

  // Recruiter tour mechanics: scroll target section into view and move Biyoo beside it
  useEffect(() => {
    if (!mounted || typeof window === 'undefined' || !engine.tourActive) return;

    const step = BIYOO_TOUR_STEPS[engine.tourStepIndex];
    if (!step) return;

    const el = document.getElementById(step.domId);
    if (el) {
      el.scrollIntoView({
        behavior: engine.reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }

    const rafId = requestAnimationFrame(() => {
      const cEl = containerRef.current;
      if (!cEl) return;
      const vw = window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      const cRect = cEl.getBoundingClientRect();
      const targetX = vw - cRect.width - 14;
      const elRect = el ? el.getBoundingClientRect() : null;
      const preferredY = elRect
        ? Math.max(195, Math.min(vh - cRect.height - 20, elRect.top + elRect.height * 0.35))
        : Math.round(vh * 0.48);
      const clamped = clampPositionToViewport(
        targetX,
        Math.max(195, preferredY),
        cRect.width,
        cRect.height
      );
      setTourPosition(clamped);
    });

    return () => cancelAnimationFrame(rafId);
  }, [mounted, engine.tourActive, engine.tourStepIndex, engine.reducedMotion]);

  const { bubbleActions, bubbleLinks } = useMemo((): {
    bubbleActions?: BiyooBubbleAction[];
    bubbleLinks?: BiyooBubbleLink[];
  } => {
    if (engine.bubbleMode === 'intent-prompt') {
      return {
        bubbleActions: [
          {
            id: 'role-recruiter',
            label: 'Recruiter',
            variant: 'primary',
            testId: 'biyoo-role-recruiter',
            onClick: () => engine.selectVisitorRole('recruiter'),
          },
          {
            id: 'role-engineer',
            label: 'Engineer',
            variant: 'secondary',
            testId: 'biyoo-role-engineer',
            onClick: () => engine.selectVisitorRole('engineer'),
          },
          {
            id: 'role-just-looking',
            label: 'Just looking',
            variant: 'secondary',
            testId: 'biyoo-role-just-looking',
            onClick: () => engine.selectVisitorRole('just-looking'),
          },
          {
            id: 'intent-skip',
            label: 'Skip',
            variant: 'ghost',
            testId: 'biyoo-intent-skip',
            onClick: () => engine.dismissIntentPrompt(),
          },
        ],
      };
    }

    if (engine.bubbleMode === 'recruiter-offer') {
      return {
        bubbleActions: [
          {
            id: 'tour-start',
            label: 'Start 60s tour',
            variant: 'primary',
            testId: 'biyoo-tour-start',
            onClick: () => engine.startTour(),
          },
          {
            id: 'tour-offer-skip',
            label: 'Skip',
            variant: 'ghost',
            testId: 'biyoo-tour-skip',
            onClick: () => engine.exitTour('skip'),
          },
        ],
      };
    }

    if (engine.bubbleMode === 'tour-step') {
      const isLast = engine.tourStepIndex >= BIYOO_TOUR_STEPS.length - 1;
      const links: BiyooBubbleLink[] = [];
      if (isLast) {
        if (identity.contact.resumePdf) {
          links.push({
            id: 'tour-resume-pdf',
            label: 'Resume PDF ↗',
            href: identity.contact.resumePdf,
            external: true,
            testId: 'biyoo-tour-resume-link',
          });
        }
        links.push({
          id: 'tour-contact-anchor',
          label: 'Contact ↓',
          href: '#contact',
          external: false,
          testId: 'biyoo-tour-contact-link',
          onClick: () => {
            const el = document.getElementById('contact');
            el?.scrollIntoView({
              behavior: engine.reducedMotion ? 'auto' : 'smooth',
              block: 'center',
            });
          },
        });
      }

      const actions: BiyooBubbleAction[] = isLast
        ? [
            {
              id: 'tour-finish',
              label: 'Finish',
              variant: 'primary',
              testId: 'biyoo-tour-next',
              onClick: () => engine.nextTourStep(),
            },
            {
              id: 'tour-exit',
              label: 'Exit',
              variant: 'ghost',
              testId: 'biyoo-tour-exit',
              onClick: () => engine.exitTour('exit'),
            },
          ]
        : [
            {
              id: 'tour-next',
              label: `Next (${engine.tourStepIndex + 1}/${BIYOO_TOUR_STEPS.length})`,
              variant: 'primary',
              testId: 'biyoo-tour-next',
              onClick: () => engine.nextTourStep(),
            },
            {
              id: 'tour-skip',
              label: 'Skip',
              variant: 'ghost',
              testId: 'biyoo-tour-skip',
              onClick: () => engine.exitTour('skip'),
            },
            {
              id: 'tour-exit',
              label: 'Exit',
              variant: 'ghost',
              testId: 'biyoo-tour-exit',
              onClick: () => engine.exitTour('exit'),
            },
          ];

      return { bubbleLinks: links.length > 0 ? links : undefined, bubbleActions: actions };
    }

    if (engine.bubbleMode === 'engineer-links') {
      const edgeCloudProj = projects.find((p) => p.id === 'edge-cloud');
      const ratifyProj = projects.find((p) => p.id === 'ratify');
      const z3Proj = projects.find((p) => p.id === 'iac-verifier');

      const links: BiyooBubbleLink[] = [];
      if (ratifyProj?.links.repo) {
        links.push({
          id: 'eng-ratify-repo',
          label: 'Ratify Repo ↗',
          href: ratifyProj.links.repo,
          external: true,
          isProof: true,
          testId: 'biyoo-eng-ratify-repo',
          onClick: () => engine.recordProofOpened(),
        });
      }
      if (ratifyProj?.links.recording) {
        links.push({
          id: 'eng-ratify-rec',
          label: 'TLA+ / Demo ↓',
          href: ratifyProj.links.recording,
          external: false,
          isProof: true,
          testId: 'biyoo-eng-ratify-proof',
          onClick: () => engine.recordProofOpened(),
        });
      }
      if (z3Proj?.links.proof) {
        links.push({
          id: 'eng-z3-proof',
          label: 'Z3 Proof ↗',
          href: z3Proj.links.proof,
          external: true,
          isProof: true,
          testId: 'biyoo-eng-z3-proof',
          onClick: () => engine.recordProofOpened(),
        });
      }
      if (z3Proj?.links.repo) {
        links.push({
          id: 'eng-z3-repo',
          label: 'iac-verifier Repo ↗',
          href: z3Proj.links.repo,
          external: true,
          isProof: true,
          testId: 'biyoo-eng-z3-repo',
          onClick: () => engine.recordProofOpened(),
        });
      }
      if (edgeCloudProj?.links.benchmark) {
        links.push({
          id: 'eng-edge-bench',
          label: 'Benchmark ↗',
          href: edgeCloudProj.links.benchmark,
          external: true,
          isProof: true,
          testId: 'biyoo-eng-benchmark',
          onClick: () => engine.recordProofOpened(),
        });
      }
      if (edgeCloudProj?.links.repo) {
        links.push({
          id: 'eng-edge-repo',
          label: 'Edge-Cloud Repo ↗',
          href: edgeCloudProj.links.repo,
          external: true,
          isProof: true,
          testId: 'biyoo-eng-edge-repo',
          onClick: () => engine.recordProofOpened(),
        });
      }

      return {
        bubbleLinks: links,
        bubbleActions: [
          {
            id: 'eng-dismiss',
            label: 'Done',
            variant: 'ghost',
            testId: 'biyoo-eng-dismiss',
            onClick: () => engine.dismissBubble(),
          },
        ],
      };
    }

    return {};
  }, [engine]);

  const handleOpenQa = useCallback(() => {
    dismissTapHint();
    updateAnchorLayout(position);
    setHasEverOpened(true);
    setIsQaOpen(true);
    engine.setQaActive(true);
  }, [dismissTapHint, engine, position, updateAnchorLayout]);

  const handleCloseQa = useCallback(() => {
    setIsQaOpen(false);
    engine.setQaActive(false);
  }, [engine]);

  const handleShowMeSection = useCallback(
    (sectionHref: string) => {
      const { domId, sectionId } = resolveSectionIdFromHash(sectionHref);
      handleCloseQa();

      const el = typeof document !== 'undefined' ? document.getElementById(domId) : null;
      if (el) {
        el.scrollIntoView({
          behavior: engine.reducedMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      }

      if (showMeTimerRef.current) {
        clearTimeout(showMeTimerRef.current);
        showMeTimerRef.current = null;
      }

      const prevPos = position;
      const moveAndPoint = () => {
        const cEl = containerRef.current;
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
        let nextPos: BiyooPosition | null = null;
        let arm: 'left' | 'right' = 'left';

        if (cEl && el) {
          const cRect = cEl.getBoundingClientRect();
          const elRect = el.getBoundingClientRect();
          const targetX = vw - cRect.width - 14;
          const preferredY = Math.max(
            180,
            Math.min(vh - cRect.height - 20, elRect.top + elRect.height * 0.3)
          );
          nextPos = clampPositionToViewport(
            targetX,
            preferredY,
            cRect.width,
            cRect.height
          );
          const biyooCenter = nextPos.x + cRect.width / 2;
          const targetCenter = elRect.left + elRect.width / 2;
          arm = targetCenter <= biyooCenter ? 'left' : 'right';
        }

        if (nextPos) {
          setShowMeTarget({ domId, prevPos, pos: nextPos });
        }
        engine.triggerShowMeSection(sectionId, arm);
      };

      if (engine.reducedMotion) {
        requestAnimationFrame(moveAndPoint);
      } else {
        setTimeout(() => requestAnimationFrame(moveAndPoint), 360);
      }

      showMeTimerRef.current = setTimeout(() => {
        setShowMeTarget(null);
        showMeTimerRef.current = null;
      }, 4500);
    },
    [engine, handleCloseQa, position]
  );

  const handleReturnFocus = useCallback(() => {
    const el = puppetContainerRef.current?.querySelector(
      '[data-testid="biyoo-silhouette-hitbox"]'
    ) as HTMLElement | null;
    el?.focus();
  }, []);

  const handleActivateQa = useCallback(() => {
    dismissTapHint();
    lastMobileTapRef.current = null;
    if (isQaOpen) {
      handleCloseQa();
    } else {
      engine.triggerClick(true);
      handleOpenQa();
    }
  }, [dismissTapHint, engine, isQaOpen, handleCloseQa, handleOpenQa]);

  const handlePuppetClick = useCallback(
    (e?: React.MouseEvent<HTMLElement>) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        if (suppressTimerRef.current) {
          clearTimeout(suppressTimerRef.current);
          suppressTimerRef.current = null;
        }
        return;
      }

      dismissTapHint();

      // Mobile (<= 767px): require double-tap (~300ms, small movement tolerance) to open Q&A;
      // single tap triggers brief happy reaction only; assistive-tech (detail===0 without pointerdown) opens directly.
      if (isMobileViewport) {
        if (isQaOpen) {
          lastMobileTapRef.current = null;
          handleCloseQa();
          return;
        }

        const now = performance.now();
        const hadRecentPointerDown =
          lastPointerDownRef.current !== null && now - lastPointerDownRef.current.time <= 600;
        if (e && e.detail === 0 && !hadRecentPointerDown) {
          handleActivateQa();
          return;
        }

        const tapX =
          e && Number.isFinite(e.clientX) && (e.clientX !== 0 || e.clientY !== 0)
            ? e.clientX
            : (lastPointerDownRef.current?.x ?? 0);
        const tapY =
          e && Number.isFinite(e.clientY) && (e.clientX !== 0 || e.clientY !== 0)
            ? e.clientY
            : (lastPointerDownRef.current?.y ?? 0);
        const prev = lastMobileTapRef.current;
        const isDoubleTap =
          prev !== null &&
          now - prev.time <= MOBILE_DOUBLE_TAP_WINDOW_MS &&
          Math.hypot(tapX - prev.x, tapY - prev.y) <= MOBILE_DOUBLE_TAP_TOLERANCE_PX;

        if (isDoubleTap) {
          lastMobileTapRef.current = null;
          engine.markDoubleTapOpened();
          engine.triggerClick(true);
          handleOpenQa();
        } else {
          lastMobileTapRef.current = { x: tapX, y: tapY, time: now };
          engine.triggerClick(true);
        }
        return;
      }

      // Desktop (> 767px): unchanged click behavior
      // If sleeping, first click wakes Biyoo with a surprised reaction
      if (engine.isSleeping) {
        engine.triggerClick(false);
        return;
      }

      const now = Date.now();
      const recent = rapidClickTimesRef.current.filter(
        (t) => now - t <= RAPID_CLICK_WINDOW_MS
      );
      recent.push(now);

      if (recent.length >= 7) {
        rapidClickTimesRef.current = [];
        engine.triggerEasterEgg('7-clicks');
        if (!isQaOpen) {
          handleOpenQa();
        }
        return;
      }

      rapidClickTimesRef.current = recent;

      if (isQaOpen) {
        handleCloseQa();
      } else {
        engine.triggerClick(false);
        handleOpenQa();
      }
    },
    [dismissTapHint, engine, isMobileViewport, isQaOpen, handleActivateQa, handleCloseQa, handleOpenQa]
  );

  const handleHitboxPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const cEl = containerRef.current;
      const pEl = puppetContainerRef.current;
      if (!cEl || !pEl) return;

      lastPointerDownRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events without active pointer
      }

      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        lastPerfTime: performance.now(),
        startContainerRect: cEl.getBoundingClientRect(),
        startPuppetRect: pEl.getBoundingClientRect(),
        isDragging: false,
        appliedDx: 0,
        appliedDy: 0,
        captureEl: e.currentTarget,
      };
    },
    []
  );

  const handleHitboxPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return;

      const dx = e.clientX - session.startClientX;
      const dy = e.clientY - session.startClientY;

      if (!session.isDragging) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        session.isDragging = true;
        dismissTapHint();
        engine.startGrab();
      }

      const nowPerf = performance.now();
      const dtSec = Math.max(0.008, (nowPerf - session.lastPerfTime) / 1000);
      const vx = (e.clientX - session.lastClientX) / dtSec;
      const vy = (e.clientY - session.lastClientY) / dtSec;
      session.lastClientX = e.clientX;
      session.lastClientY = e.clientY;
      session.lastPerfTime = nowPerf;
      engine.pushDragVelocity(vx, vy);

      // Allow dragging partially off-screen so edge-drop detection can trigger,
      // while keeping at least half of Biyoo reachable.
      const vw = window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      const rect = session.startContainerRect;
      const rawX = rect.left + dx;
      const rawY = rect.top + dy;
      const softX = Math.max(-rect.width * 0.45, Math.min(vw - rect.width * 0.55, rawX));
      const softY = Math.max(-rect.height * 0.45, Math.min(vh - rect.height * 0.55, rawY));

      session.appliedDx = softX - rect.left;
      session.appliedDy = softY - rect.top;

      if (containerRef.current) {
        containerRef.current.style.transform = `translate3d(${session.appliedDx}px, ${session.appliedDy}px, 0)`;
      }
      updateAnchorLayout(position, session.appliedDx, session.appliedDy);
    },
    [dismissTapHint, engine, position, updateAnchorLayout]
  );

  const finishDragSession = useCallback(
    (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return;
      dragRef.current = null;

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }

      if (containerRef.current) {
        containerRef.current.style.transform = '';
      }

      if (!session.isDragging) {
        return;
      }

      suppressNextClickRef.current = true;
      if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = setTimeout(() => {
        suppressNextClickRef.current = false;
        suppressTimerRef.current = null;
      }, 200);

      if (cancelled) {
        engine.cancelGrab();
        updateAnchorLayout(position);
        return;
      }

      const cRect = session.startContainerRect;
      const pRect = session.startPuppetRect;
      const rawContainerX = cRect.left + session.appliedDx;
      const rawContainerY = cRect.top + session.appliedDy;
      const rawPuppetRect = {
        left: pRect.left + session.appliedDx,
        top: pRect.top + session.appliedDy,
        right: pRect.right + session.appliedDx,
        bottom: pRect.bottom + session.appliedDy,
      };

      const dropTarget = detectDropTarget(rawPuppetRect, containerRef.current);
      const clamped = clampPositionToViewport(
        rawContainerX,
        rawContainerY,
        cRect.width,
        cRect.height,
        isMobileViewport
      );

      let settled = clamped;
      if (isMobileViewport) {
        const { minX, maxX, minY, maxY } = getViewportBounds(cRect.width, cRect.height, true);
        const obstacles = collectMobileDropObstacles();
        settled = findNearestClearPosition(
          clamped.x,
          clamped.y,
          cRect.width,
          cRect.height,
          obstacles,
          minX,
          maxX,
          minY,
          maxY
        );
      }

      setPosition(settled);
      writeSavedPosition(settled);
      engine.dropGrab(dropTarget);
      requestAnimationFrame(() => updateAnchorLayout(settled));
    },
    [engine, isMobileViewport, position, updateAnchorLayout]
  );

  const handleHitboxPointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      finishDragSession(e, false);
    },
    [finishDragSession]
  );

  const handleHitboxPointerCancel = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      finishDragSession(e, true);
    },
    [finishDragSession]
  );

  const handleHitboxKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Escape' && dragRef.current?.isDragging) {
        e.preventDefault();
        const session = dragRef.current;
        dragRef.current = null;
        suppressNextClickRef.current = true;
        if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = setTimeout(() => {
          suppressNextClickRef.current = false;
          suppressTimerRef.current = null;
        }, 200);
        if (containerRef.current) {
          containerRef.current.style.transform = '';
        }
        try {
          if (session.captureEl.hasPointerCapture(session.pointerId)) {
            session.captureEl.releasePointerCapture(session.pointerId);
          }
        } catch {
          // ignore
        }
        engine.cancelGrab();
        return;
      }

      if (!e.shiftKey) return;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -KEYBOARD_STEP_PX;
      else if (e.key === 'ArrowRight') dx = KEYBOARD_STEP_PX;
      else if (e.key === 'ArrowUp') dy = -KEYBOARD_STEP_PX;
      else if (e.key === 'ArrowDown') dy = KEYBOARD_STEP_PX;
      else return;

      e.preventDefault();
      const cEl = containerRef.current;
      if (!cEl) return;
      const rect = cEl.getBoundingClientRect();
      const baseX = position ? position.x : rect.left;
      const baseY = position ? position.y : rect.top;
      const clamped = clampPositionToViewport(baseX + dx, baseY + dy, rect.width, rect.height);
      setPosition(clamped);
      writeSavedPosition(clamped);
      engine.recordKeyboardMove();
      requestAnimationFrame(() => updateAnchorLayout(clamped));
    },
    [engine, position, updateAnchorLayout]
  );

  const resetPosition = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.style.transform = '';
    }
    setPosition(null);
    writeSavedPosition(null);
    requestAnimationFrame(() => updateAnchorLayout(null));
  }, [updateAnchorLayout]);

  const handleResetPosition = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      resetPosition();
    },
    [resetPosition]
  );

  // Load after first paint (client-only mount) and hide on /skip or /biyoo-test or if disabled for benchmarking
  let disabled = false;
  try {
    if (typeof sessionStorage !== 'undefined') {
      disabled = sessionStorage.getItem('biyoo_disabled') === 'true';
    }
  } catch {
    // ignore
  }

  if (!mounted || disabled || pathname === '/skip' || pathname === '/biyoo-test') {
    return null;
  }

  // Map section mood to required values: happy | alert | serious | none
  const moodAttr =
    engine.activeSection === 'edge-cloud'
      ? 'happy'
      : engine.activeSection === 'ratify'
      ? 'alert'
      : engine.activeSection === 'iac-verifier'
      ? 'serious'
      : 'none';

  const isUserPositioned = position !== null;
  const isPositioned = effectivePosition !== null;
  const isActivelyPositionedAttr =
    isUserPositioned || engine.tourActive || Boolean(showMeTarget?.pos);
  const isRestingDodgeActive = !isActivelyPositionedAttr && Boolean(isDodgeActive && restingDodgePos);
  const mobileTuckSide: 'left' | 'right' =
    effectivePosition &&
    typeof window !== 'undefined' &&
    effectivePosition.x < window.innerWidth / 2 - 48
      ? 'left'
      : 'right';
  const isNearBottomLeft =
    isMobileViewport &&
    isPositioned &&
    effectivePosition !== null &&
    typeof window !== 'undefined' &&
    effectivePosition.x < window.innerWidth / 2 - 48 &&
    effectivePosition.y > window.innerHeight - 180;

  return (
    <aside
      ref={containerRef}
      aria-label="Biyoo Companion Mascot"
      data-testid="global-biyoo-container"
      data-biyoo-state={engine.brainState}
      data-biyoo-positioned={isActivelyPositionedAttr ? 'true' : 'false'}
      data-biyoo-resting-dodge={isRestingDodgeActive ? 'true' : 'false'}
      data-biyoo-peek-mode="false"
      data-biyoo-peek-tucked="false"
      data-biyoo-side={mobileTuckSide}
      data-biyoo-near-bottom-left={isNearBottomLeft ? 'true' : 'false'}
      data-biyoo-tour-active={engine.tourActive ? 'true' : 'false'}
      data-biyoo-tour-step={engine.tourActive ? String(engine.tourStepIndex) : ''}
      data-biyoo-role={engine.visitorRole || 'unset'}
      data-biyoo-memory-count={String(engine.memoryCalloutsCount)}
      data-biyoo-unprompted-count={String(engine.unpromptedBubblesCount)}
      data-biyoo-reminder-count={String(engine.doubleTapReminderCount)}
      data-biyoo-double-tap-opened={engine.doubleTapOpened ? 'true' : 'false'}
      data-biyoo-interacted={engine.hasInteractedWithBiyoo ? 'true' : 'false'}
      className={`fixed ${isPositioned || isQaOpen || engine.bubbleText || engine.isCarried ? 'z-[55]' : 'z-40'} select-none pointer-events-none flex flex-col items-end`}
      style={
        isPositioned && effectivePosition
          ? {
              left: `${effectivePosition.x}px`,
              top: `${effectivePosition.y}px`,
              right: 'auto',
              bottom: 'auto',
              transition:
                (engine.tourActive || showMeTarget) && !engine.reducedMotion
                  ? 'left 0.42s cubic-bezier(0.22, 1, 0.36, 1), top 0.42s cubic-bezier(0.22, 1, 0.36, 1)'
                  : undefined,
            }
          : {
              right: isMobileViewport
                ? 'calc(0.75rem + env(safe-area-inset-right, 0px))'
                : 'calc(1rem + env(safe-area-inset-right, 0px))',
              bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
            }
      }
    >
      {/* Lazy-loaded Q&A Panel */}
      {hasEverOpened && (
        <BiyooQaModal
          isOpen={isQaOpen}
          onClose={handleCloseQa}
          onExpressionChange={(expr) => {
            engine.setExpression(expr);
          }}
          onReturnFocus={handleReturnFocus}
          currentExpression={engine.currentExpression}
          reducedMotion={engine.reducedMotion}
          anchorStyle={qaAnchor.style}
          tailEdge={qaAnchor.tailEdge}
          tailOffset={qaAnchor.tailOffset}
          transformOrigin={qaAnchor.transformOrigin}
          visitorRole={engine.visitorRole}
          onSelectVisitorRole={(role) => {
            handleCloseQa();
            engine.selectVisitorRole(role, true);
          }}
          onShowMeSection={handleShowMeSection}
          isMobile={isMobileViewport}
          quietMode={engine.quietMode}
          onToggleQuietMode={engine.toggleQuietMode}
          onResetPosition={resetPosition}
          isUserPositioned={isUserPositioned}
        />
      )}

      {/* Controls cluster: puppet + (desktop-only) floating strip */}
      <div className="biyoo-controls-cluster flex flex-col items-end">
        {/* Puppet Container (~140px on desktop, ~72px on mobile) - box corners remain pointer-events-none */}
        <div
          ref={setContainerRef}
          data-testid="biyoo-live-puppet"
          data-biyoo-puppet="global"
          data-biyoo-state={engine.brainState}
          data-biyoo-expression={engine.currentExpression}
          data-biyoo-mood={moodAttr}
          data-biyoo-mood-section={engine.activeSection || 'none'}
          className="relative w-[72px] h-[72px] md:w-[140px] md:h-[140px] pointer-events-none"
        >
          {/* First-visit mobile hint: soft glow ring + "Double-tap me to ask" label (~4s, once) */}
          {isMobileViewport && showTapHint && !isQaOpen && !engine.isCarried && (
            <>
              <span
                data-testid="biyoo-tap-hint-ring"
                aria-hidden="true"
                className={`pointer-events-none absolute inset-[6%] rounded-full border border-star/70 shadow-[0_0_16px_rgba(94,225,230,0.45)] ${
                  engine.reducedMotion ? '' : 'biyoo-tap-hint-ring-anim'
                }`}
              />
              <span
                data-testid="biyoo-tap-hint"
                className={`pointer-events-none absolute -bottom-2 ${
                  mobileTuckSide === 'left' ? 'left-0' : 'right-0'
                } z-30 px-1.5 py-0.5 rounded-full border border-star/65 bg-[#070e1d]/95 text-star font-mono text-xs font-semibold tracking-wide whitespace-nowrap shadow-md max-w-[calc(100vw-24px)]`}
              >
                Double-tap me to ask
              </span>
            </>
          )}
          <span
            data-testid="biyoo-current-expression"
            className="sr-only"
            aria-hidden="true"
          >
            {engine.currentExpression}
          </span>
          <BiyooPuppet
            params={engine.faceParams}
            expression={engine.currentExpression}
            isBreathing={!engine.reducedMotion && !engine.isPaused}
            isArmSwinging={!engine.reducedMotion && !engine.isPaused}
            isSleeping={engine.isSleeping}
            isHopping={engine.isHopping}
            isPaused={engine.isPaused}
            isCarried={engine.isCarried}
            draggable
            pointingArm={engine.pointingArm}
            speechBubble={isQaOpen ? null : engine.bubbleText}
            bubbleKey={engine.bubbleKey}
            onDismissBubble={engine.dismissBubble}
            bubbleActions={bubbleActions}
            bubbleLinks={bubbleLinks}
            reducedMotion={engine.reducedMotion}
            bubbleAlign={anchorMeta.bubbleSide}
            bubbleVertical={anchorMeta.bubbleVertical}
            bubbleDockStyle={anchorMeta.bubbleDockStyle}
            hitboxAriaLabel={
              isMobileViewport
                ? 'Double-tap to ask Biyoo'
                : "Ask Biyoo about Sumit's work (drag to move, Shift+Arrow to nudge)"
            }
            onPuppetClick={handlePuppetClick}
            onPuppetActivate={isMobileViewport ? handleActivateQa : undefined}
            onHitboxPointerDown={handleHitboxPointerDown}
            onHitboxPointerMove={handleHitboxPointerMove}
            onHitboxPointerUp={handleHitboxPointerUp}
            onHitboxPointerCancel={handleHitboxPointerCancel}
            onHitboxKeyDown={handleHitboxKeyDown}
          />
        </div>

        {/* Desktop-only floating strip: Ask Biyoo pill + Biyoo on/quiet control + Reset Biyoo position action */}
        {!isMobileViewport && (
          <div className="biyoo-controls-row pointer-events-auto select-none mt-1.5 flex items-center gap-1 whitespace-nowrap">
            {!isQaOpen && (
              <button
                type="button"
                id="biyoo-ask-pill"
                data-testid="biyoo-ask-pill"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenQa();
                }}
                aria-label="Ask Biyoo about Sumit's work"
                className="min-h-[44px] min-w-[44px] -my-2.5 py-2.5 rounded-full text-xs font-mono tracking-normal transition-all duration-200 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
              >
                <span className="px-2 py-0.5 rounded-full border border-star/45 hover:border-star bg-ink/90 text-star hover:text-feather shadow-md backdrop-blur-md inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-star flex-shrink-0" aria-hidden="true" />
                  <span>Ask Biyoo</span>
                </span>
              </button>
            )}

            <button
              type="button"
              id="biyoo-quiet-toggle"
              data-testid="biyoo-quiet-toggle"
              onClick={(e) => {
                e.stopPropagation();
                engine.toggleQuietMode();
              }}
              aria-label={
                engine.quietMode
                  ? 'Biyoo · quiet (click to enable reactions)'
                  : 'Biyoo · on (click to quiet reactions)'
              }
              title={
                engine.quietMode
                  ? 'Biyoo is quiet (blink and breathe only). Click to enable reactions'
                  : 'Biyoo is on. Click to quiet reactions'
              }
              className="min-h-[44px] min-w-[44px] -my-2.5 py-2.5 rounded-full text-xs font-mono tracking-normal transition-all duration-200 inline-flex items-center justify-center focus:outline-none focus:ring-1 focus:ring-cyan-400"
            >
              <span className="px-2 py-0.5 rounded-full border border-white/20 hover:border-cyan-400 bg-[#070e1d]/90 text-feather/80 hover:text-star shadow-md backdrop-blur-md inline-flex items-center gap-1">
                <span
                  className={`w-1.5 h-1.5 rounded-full transition-colors flex-shrink-0 ${
                    engine.quietMode ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
                  }`}
                />
                <span className="biyoo-toggle-text">{engine.quietMode ? 'Biyoo · quiet' : 'Biyoo · on'}</span>
              </span>
            </button>

            {isUserPositioned && (
              <button
                type="button"
                id="biyoo-reset-position"
                data-testid="biyoo-reset-position"
                onClick={handleResetPosition}
                aria-label="Reset Biyoo position"
                title="Reset Biyoo position"
                className="min-h-[44px] min-w-[44px] -my-2.5 -mx-1.5 sm:-mx-3 py-2.5 rounded-full text-xs font-mono tracking-normal transition-all duration-200 inline-flex items-center justify-center focus:outline-none focus:ring-1 focus:ring-cyan-400"
              >
                <span className="px-1.5 py-0.5 rounded-full border border-white/20 hover:border-cyan-400 bg-[#070e1d]/90 text-feather/80 hover:text-star shadow-md backdrop-blur-md inline-flex items-center justify-center" aria-hidden="true">
                  ↺
                </span>
                <span className="sr-only">Reset Biyoo position</span>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

export default GlobalBiyoo;
