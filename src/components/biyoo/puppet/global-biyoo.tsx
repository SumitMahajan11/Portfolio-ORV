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
import type { BiyooQaTailEdge } from './biyoo-qa-modal';
import { identity, projects } from '@/content';

// Lazy-load Q&A modal and matching engine on first open
const BiyooQaModal = dynamic(
  () => import('./biyoo-qa-modal').then((m) => m.BiyooQaModal),
  { ssr: false }
);

const emptySubscribe = () => () => {};
const POSITION_STORAGE_KEY = 'biyoo_position';
const SAFE_MARGIN_PX = 12;
const DRAG_THRESHOLD_PX = 6;
const KEYBOARD_STEP_PX = 24;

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

function clampPositionToViewport(
  x: number,
  y: number,
  width: number,
  height: number
): BiyooPosition {
  if (typeof window === 'undefined') return { x, y };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const minX = vw >= width + SAFE_MARGIN_PX * 2 ? SAFE_MARGIN_PX : Math.max(0, (vw - width) / 2);
  const maxX = Math.max(minX, vw - width - SAFE_MARGIN_PX);
  const minY = vh >= height + SAFE_MARGIN_PX * 2 ? SAFE_MARGIN_PX : Math.max(0, (vh - height) / 2);
  const maxY = Math.max(minY, vh - height - SAFE_MARGIN_PX);
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, x))),
    y: Math.round(Math.max(minY, Math.min(maxY, y))),
  };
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
  const [tourPosition, setTourPosition] = useState<BiyooPosition | null>(null);
  const [anchorMeta, setAnchorMeta] = useState<{
    bubbleSide: 'left' | 'right';
    bubbleVertical: 'top' | 'bottom';
  }>({ bubbleSide: 'right', bubbleVertical: 'top' });
  const [qaAnchor, setQaAnchor] = useState<QaAnchorState>(DEFAULT_QA_ANCHOR);

  const containerRef = useRef<HTMLElement | null>(null);
  const puppetContainerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<ActiveDragSession | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      const vh = window.innerHeight;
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
      const nextBubbleSide: 'left' | 'right' =
        !isActivelyMoved
          ? 'right'
          : rightSpace > leftSpace
          ? 'left'
          : 'right';
      const nextBubbleVertical: 'top' | 'bottom' = puppetTop < 185 ? 'bottom' : 'top';

      setAnchorMeta((prev) =>
        prev.bubbleSide === nextBubbleSide && prev.bubbleVertical === nextBubbleVertical
          ? prev
          : { bubbleSide: nextBubbleSide, bubbleVertical: nextBubbleVertical }
      );

      // Compute anchored Q&A panel coordinates so it springs from Biyoo,
      // flips near viewport edges, never covers Biyoo, and never clips.
      const margin = 12;
      const gap = 14;
      const panelW = Math.round(vw < 640 ? Math.min(351, vw - margin * 2) : Math.min(360, vw - margin * 2));
      const puppetCenterX = puppetLeft + pRect.width / 2;
      const puppetCenterY = puppetTop + pRect.height / 2;

      const spaceAbove = puppetTop - margin - gap;
      const spaceBelow = vh - containerBottom - margin - gap;
      const spaceLeft = puppetLeft - margin - gap;
      const spaceRight = vw - puppetRight - margin - gap;

      let nextQaAnchor: QaAnchorState;
      const useSideFallback =
        spaceAbove < 230 &&
        spaceBelow < 230 &&
        Math.max(spaceLeft, spaceRight) >= Math.min(panelW, 280);

      if (useSideFallback) {
        const placeOnRight = spaceRight >= spaceLeft;
        const sideW = Math.min(panelW, Math.round(Math.max(240, placeOnRight ? spaceRight : spaceLeft)));
        const qaLeft = placeOnRight
          ? Math.round(puppetRight + gap)
          : Math.round(puppetLeft - gap - sideW);
        const maxH = Math.round(Math.min(440, vh - margin * 2));
        const qaTop = Math.round(
          Math.max(margin, Math.min(vh - maxH - margin, puppetCenterY - maxH * 0.5))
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
            maxHeight: `${maxH}px`,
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
        const placeAbove = spaceAbove >= 260 || spaceAbove >= spaceBelow;

        if (placeAbove) {
          const qaBottom = Math.round(vh - puppetTop + gap);
          const maxH = Math.round(Math.max(150, Math.min(440, spaceAbove)));
          nextQaAnchor = {
            style: {
              left: `${qaLeft}px`,
              right: 'auto',
              top: 'auto',
              bottom: `${qaBottom}px`,
              width: `${panelW}px`,
              maxHeight: `${maxH}px`,
            },
            tailEdge: 'bottom',
            tailOffset,
            transformOrigin: `${tailOffset}px calc(100% + 12px)`,
          };
        } else {
          const qaTop = Math.round(containerBottom + gap);
          const maxH = Math.round(Math.max(150, Math.min(440, spaceBelow)));
          nextQaAnchor = {
            style: {
              left: `${qaLeft}px`,
              right: 'auto',
              top: `${qaTop}px`,
              bottom: 'auto',
              width: `${panelW}px`,
              maxHeight: `${maxH}px`,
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
    []
  );

  // Clamp saved position on mount and on viewport resize / orientation change
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;

    const reclamp = () => {
      requestAnimationFrame(() => {
        const cEl = containerRef.current;
        if (!cEl) return;
        if (position !== null) {
          const rect = cEl.getBoundingClientRect();
          const clamped = clampPositionToViewport(position.x, position.y, rect.width, rect.height);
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
    return () => {
      window.removeEventListener('resize', reclamp);
      window.removeEventListener('orientationchange', reclamp);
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

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
    };
  }, []);

  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      puppetContainerRef.current = node;
      engine.setPuppetRootRef(node);
    },
    [engine]
  );

  const effectivePosition = engine.tourActive ? tourPosition ?? position : position;

  useLayoutEffect(() => {
    if (!mounted) return;
    updateAnchorLayout(effectivePosition);
  }, [mounted, effectivePosition, isQaOpen, updateAnchorLayout]);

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
      const vh = window.innerHeight;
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
    updateAnchorLayout(position);
    setHasEverOpened(true);
    setIsQaOpen(true);
    engine.setQaActive(true);
  }, [engine, position, updateAnchorLayout]);

  const handleCloseQa = useCallback(() => {
    setIsQaOpen(false);
    engine.setQaActive(false);
  }, [engine]);

  const handleReturnFocus = useCallback(() => {
    const el = puppetContainerRef.current?.querySelector(
      '[data-testid="biyoo-silhouette-hitbox"]'
    ) as HTMLElement | null;
    el?.focus();
  }, []);

  const handlePuppetClick = useCallback(() => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      if (suppressTimerRef.current) {
        clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
      return;
    }

    // If sleeping, first click wakes Biyoo with a surprised reaction
    if (engine.isSleeping) {
      engine.triggerClick();
      return;
    }

    if (isQaOpen) {
      handleCloseQa();
    } else {
      engine.triggerClick();
      handleOpenQa();
    }
  }, [engine, isQaOpen, handleCloseQa, handleOpenQa]);

  const handleHitboxPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const cEl = containerRef.current;
      const pEl = puppetContainerRef.current;
      if (!cEl || !pEl) return;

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
      const vh = window.innerHeight;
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
    [engine, position, updateAnchorLayout]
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
        cRect.height
      );

      setPosition(clamped);
      writeSavedPosition(clamped);
      engine.dropGrab(dropTarget);
      requestAnimationFrame(() => updateAnchorLayout(clamped));
    },
    [engine, position, updateAnchorLayout]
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

  const handleResetPosition = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (containerRef.current) {
        containerRef.current.style.transform = '';
      }
      setPosition(null);
      writeSavedPosition(null);
      requestAnimationFrame(() => updateAnchorLayout(null));
    },
    [updateAnchorLayout]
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

  return (
    <aside
      ref={containerRef}
      aria-label="Biyoo Companion Mascot"
      data-testid="global-biyoo-container"
      data-biyoo-state={engine.brainState}
      data-biyoo-positioned={isPositioned ? 'true' : 'false'}
      data-biyoo-tour-active={engine.tourActive ? 'true' : 'false'}
      data-biyoo-tour-step={engine.tourActive ? String(engine.tourStepIndex) : ''}
      data-biyoo-role={engine.visitorRole || 'unset'}
      data-biyoo-memory-count={String(engine.memoryCalloutsCount)}
      className={`fixed ${isPositioned || isQaOpen || engine.bubbleText || engine.isCarried ? 'z-[55]' : 'z-40'} select-none pointer-events-none flex flex-col items-end`}
      style={
        isPositioned && effectivePosition
          ? {
              left: `${effectivePosition.x}px`,
              top: `${effectivePosition.y}px`,
              right: 'auto',
              bottom: 'auto',
              transition:
                engine.tourActive && !engine.reducedMotion
                  ? 'left 0.42s cubic-bezier(0.22, 1, 0.36, 1), top 0.42s cubic-bezier(0.22, 1, 0.36, 1)'
                  : undefined,
            }
          : {
              right: 'calc(1rem + env(safe-area-inset-right, 0px))',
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
        />
      )}

      {/* Controls cluster: column on desktop, side-by-side row on short mobile */}
      <div className="biyoo-controls-cluster flex flex-col items-end">
        {/* Puppet Container (~140px on desktop, ~96px on mobile) - box corners remain pointer-events-none */}
        <div
          ref={setContainerRef}
          data-testid="biyoo-live-puppet"
          data-biyoo-puppet="global"
          data-biyoo-state={engine.brainState}
          data-biyoo-expression={engine.currentExpression}
          data-biyoo-mood={moodAttr}
          data-biyoo-mood-section={engine.activeSection || 'none'}
          className="relative w-[96px] h-[96px] sm:w-[140px] sm:h-[140px] pointer-events-none"
        >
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
            speechBubble={engine.bubbleText}
            bubbleKey={engine.bubbleKey}
            onDismissBubble={engine.dismissBubble}
            bubbleActions={bubbleActions}
            bubbleLinks={bubbleLinks}
            reducedMotion={engine.reducedMotion}
            bubbleAlign={anchorMeta.bubbleSide}
            bubbleVertical={anchorMeta.bubbleVertical}
            onPuppetClick={handlePuppetClick}
            onHitboxPointerDown={handleHitboxPointerDown}
            onHitboxPointerMove={handleHitboxPointerMove}
            onHitboxPointerUp={handleHitboxPointerUp}
            onHitboxPointerCancel={handleHitboxPointerCancel}
            onHitboxKeyDown={handleHitboxKeyDown}
          />
        </div>

        {/* Biyoo on/quiet control + Reset Biyoo position action */}
        <div className="pointer-events-auto select-none mt-1.5 flex items-center gap-1.5">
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
                ? 'Biyoo is quiet. Click to enable reactions'
                : 'Biyoo is active. Click to quiet reactions'
            }
            title={
              engine.quietMode
                ? 'Biyoo is quiet (blink and breathe only). Click to enable reactions'
                : 'Biyoo is on. Click to quiet reactions'
            }
            className="px-3 py-1 rounded-full text-[11px] font-mono tracking-wider transition-all duration-200 backdrop-blur-md flex items-center gap-1.5 border border-white/20 hover:border-cyan-400 bg-[#070e1d]/90 text-white/80 hover:text-cyan-200 shadow-md focus:outline-none focus:ring-1 focus:ring-cyan-400"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors flex-shrink-0 ${
                engine.quietMode ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
              }`}
            />
            <span className="biyoo-toggle-text">{engine.quietMode ? 'Biyoo · quiet' : 'Biyoo · on'}</span>
          </button>

          {isUserPositioned && (
            <button
              type="button"
              id="biyoo-reset-position"
              data-testid="biyoo-reset-position"
              onClick={handleResetPosition}
              aria-label="Reset Biyoo position"
              title="Reset Biyoo position"
              className="px-2 py-1 rounded-full text-[11px] font-mono tracking-wider transition-all duration-200 backdrop-blur-md flex items-center justify-center border border-white/20 hover:border-cyan-400 bg-[#070e1d]/90 text-white/80 hover:text-cyan-200 shadow-md focus:outline-none focus:ring-1 focus:ring-cyan-400"
            >
              <span aria-hidden="true">↺</span>
              <span className="sr-only">Reset Biyoo position</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

export default GlobalBiyoo;
