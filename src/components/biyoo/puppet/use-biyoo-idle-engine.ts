'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { BiyooExpressionName, BiyooFaceParams } from './types';
import { BIYOO_PRESETS } from './presets';
import type { BiyooSectionId } from '../biyooLines';
import {
  BUBBLE_AUTO_HIDE_MS,
  BUBBLE_COOLDOWN_MS,
  MOBILE_BUBBLE_AUTO_HIDE_MS,
  DOUBLE_TAP_REMINDER_DELAY_MS,
  MAX_DOUBLE_TAP_REMINDERS_PER_VISIT,
  CURSOR_STILL_DELAY_MS,
  FAST_SCROLL_SPEED_THRESHOLD_PX_PER_SEC,
  FAST_SCROLL_SUSTAINED_MS,
  HERO_INTENT_DELAY_MS,
  IDLE_LADDER_CURIOUS_MS,
  IDLE_LADDER_SLEEPING_MS,
  IDLE_LADDER_SLEEPY_MS,
  LINGER_DURATION_MS,
  LINGER_VISIBILITY_RATIO,
  TAB_AWAY_DELAY_MS,
  createInitialBrainContext,
  getBrainExpression,
  reduceBiyooBrain,
  type BiyooBrainContext,
  type BiyooBrainEvent,
  type BiyooBrainState,
  type BiyooBubbleMode,
  type BiyooDropTarget,
  type BiyooProjectId,
  type BiyooVisitorRole,
} from './biyoo-brain';

export {
  BUBBLE_COOLDOWN_MS,
  DOUBLE_TAP_REMINDER_DELAY_MS,
  MAX_DOUBLE_TAP_REMINDERS_PER_VISIT,
  CURSOR_STILL_DELAY_MS,
  FAST_SCROLL_SPEED_THRESHOLD_PX_PER_SEC,
  FAST_SCROLL_SUSTAINED_MS,
  IDLE_LADDER_CURIOUS_MS,
  IDLE_LADDER_SLEEPY_MS,
  IDLE_LADDER_SLEEPING_MS,
  LINGER_DURATION_MS,
  LINGER_VISIBILITY_RATIO,
  TAB_AWAY_DELAY_MS,
};

export interface IdleEngineLogEntry {
  timestamp: number;
  timeString: string;
  isoString: string;
  state: BiyooExpressionName;
  brainState: BiyooBrainState;
  bubble: string | null;
  action: string;
  measuredValue?: string | number;
}

export interface BlinkLogEntry {
  timestamp: number;
  isoString: string;
  deltaMs: number;
}

export interface UseBiyooIdleEngineOptions {
  initialIdleScale?: number;
  initialQuietMode?: boolean;
  enableQueryScale?: boolean;
  /** Enables 100ms idleSeconds React state updates (for /biyoo-test ticker only) */
  trackIdleSeconds?: boolean;
  /** Enables IntersectionObserver + scroll-to-bottom + return-to-top page sensors */
  enablePageObservers?: boolean;
  /** Enables desktop pointer eye-follow CSS var updates */
  enableEyeFollow?: boolean;
  /** Enables local late-night and return-visitor session greetings */
  enableSessionGreetings?: boolean;
}

const OBSERVED_SECTION_MAP: Record<string, BiyooSectionId> = {
  'hero-scene': 'hero',
  'scenario-select': 'scenarios',
  'edge-cloud': 'edge-cloud',
  ratify: 'ratify',
  'iac-verifier': 'iac-verifier',
  'side-quests': 'side-quests',
  'readers-record': 'skills',
  contact: 'contact',
};

const MAX_EYE_OFFSET_PX = 4;

function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia('(max-width: 767px)').matches || window.innerWidth <= 767;
  } catch {
    return window.innerWidth <= 767;
  }
}

function readDoubleTapOpened(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('biyoo_double_tap_opened') === 'true';
  } catch {
    return false;
  }
}

function isSoundToastVisibleInDom(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.getElementById('sound-permission-prompt');
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function useBiyooIdleEngine(options: UseBiyooIdleEngineOptions = {}) {
  const {
    initialIdleScale = 1.0,
    initialQuietMode = false,
    enableQueryScale = false,
    trackIdleSeconds = false,
    enablePageObservers = true,
    enableEyeFollow = true,
    enableSessionGreetings = false,
  } = options;

  const isTestbenchRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/biyoo-test');
  const shouldTrackTicker = trackIdleSeconds || isTestbenchRoute;

  const [idleScale, setIdleScale] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const isTestbench =
          enableQueryScale ||
          window.location.pathname.startsWith('/biyoo-test') ||
          process.env.NODE_ENV !== 'production';
        if (isTestbench) {
          const sp = new URLSearchParams(window.location.search);
          const scaleParam = sp.get('idleScale');
          if (scaleParam) {
            const val = parseFloat(scaleParam);
            if (!isNaN(val) && val > 0) return val;
          }
        }
      } catch {
        // ignore
      }
    }
    return initialIdleScale;
  });

  const [quietMode, setQuietModeState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('biyoo_quiet_mode');
        if (saved !== null) {
          const parsed = JSON.parse(saved);
          if (typeof parsed === 'boolean') return parsed;
        }
      } catch {
        // ignore
      }
    }
    return initialQuietMode;
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch {
        // ignore
      }
    }
    return false;
  });

  const [isDocumentHidden, setIsDocumentHidden] = useState<boolean>(() => {
    if (typeof document !== 'undefined') return document.hidden;
    return false;
  });

  // Single source of truth state machine
  const brainRef = useRef<BiyooBrainContext>(createInitialBrainContext(quietMode));
  const [brainState, setBrainState] = useState<BiyooBrainState>('idle');
  const [baseExpression, setBaseExpression] = useState<BiyooExpressionName>('neutral');
  const [activeSection, setActiveSection] = useState<BiyooSectionId | null>('hero');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubbleKey, setBubbleKey] = useState<number>(0);
  const [pointingArm, setPointingArm] = useState<'left' | 'right' | null>(null);
  const [isHopping, setIsHopping] = useState<boolean>(false);
  const [isBlinking, setIsBlinking] = useState<boolean>(false);
  const [idleSeconds, setIdleSeconds] = useState<number>(0);
  const [bubbleMode, setBubbleMode] = useState<BiyooBubbleMode>('normal');
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourStepIndex, setTourStepIndex] = useState<number>(0);
  const [visitorRole, setVisitorRole] = useState<BiyooVisitorRole | null>(null);
  const [viewedProjects, setViewedProjects] = useState<BiyooProjectId[]>([]);
  const [memoryCalloutsCount, setMemoryCalloutsCount] = useState<number>(0);
  const [unpromptedBubblesCount, setUnpromptedBubblesCount] = useState<number>(0);
  const [hasInteractedWithBiyoo, setHasInteractedWithBiyoo] = useState<boolean>(false);
  const [doubleTapReminderCount, setDoubleTapReminderCount] = useState<number>(0);
  const [doubleTapOpened, setDoubleTapOpened] = useState<boolean>(false);

  // Logs & metrics (for /biyoo-test)
  const logEntriesRef = useRef<IdleEngineLogEntry[]>([]);
  const [logEntries, setLogEntries] = useState<IdleEngineLogEntry[]>([]);
  const blinkHistoryRef = useRef<BlinkLogEntry[]>([]);
  const [blinkHistory, setBlinkHistory] = useState<BlinkLogEntry[]>([]);

  // Refs for timers, DOM target, and eye-follow (zero useState per animation frame)
  const puppetRootRef = useRef<HTMLElement | null>(null);
  const eyeCurrentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const eyeTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const eyeRafRef = useRef<number | null>(null);
  const dangleRafRef = useRef<number | null>(null);
  const dangleTargetVelRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const dangleCurrentRef = useRef<{ vx: number; vy: number; phase: number }>({ vx: 0, vy: 0, phase: 0 });
  const dizzyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTouchPointerRef = useRef<boolean>(false);

  const idleScaleRef = useRef<number>(idleScale);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const documentHiddenRef = useRef<boolean>(isDocumentHidden);
  const lastActivityRef = useRef<number>(0);
  const lastScrollTimeMsRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);
  const lastScrollPerfTimeRef = useRef<number>(0);
  const fastScrollStartRef = useRef<number>(0);
  const lastFastScrollPerfRef = useRef<number>(0);
  const lingerHandledElementRef = useRef<Element | null>(null);
  const hoverTargetRef = useRef<Element | null>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const tabAwayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasTabAwayRef = useRef<boolean>(false);
  const originalTitleRef = useRef<string>('');
  const hiddenStartedAtRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const dispatchBrainRef = useRef<(event: BiyooBrainEvent) => void>(() => {});

  useEffect(() => {
    idleScaleRef.current = idleScale;
  }, [idleScale]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    documentHiddenRef.current = isDocumentHidden;
  }, [isDocumentHidden]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const now = Date.now();
      lastActivityRef.current = now;
      lastScrollTimeMsRef.current = now;
    }
    if (typeof document !== 'undefined' && !originalTitleRef.current && document.title) {
      originalTitleRef.current = document.title;
    }
  }, []);

  const appendLog = useCallback(
    (
      nextBrainState: BiyooBrainState,
      nextExpression: BiyooExpressionName,
      bubble: string | null,
      action: string,
      measuredValue?: string | number
    ) => {
      const now = Date.now();
      const d = new Date(now);
      const entry: IdleEngineLogEntry = {
        timestamp: now,
        timeString:
          d.toTimeString().split(' ')[0] + '.' + String(d.getMilliseconds()).padStart(3, '0'),
        isoString: d.toISOString(),
        state: nextExpression,
        brainState: nextBrainState,
        bubble,
        action,
        measuredValue,
      };
      logEntriesRef.current = [entry, ...logEntriesRef.current.slice(0, 49)];
      if (shouldTrackTicker) {
        setLogEntries([...logEntriesRef.current]);
      }
    },
    [shouldTrackTicker]
  );

  const clearBubbleTimer = useCallback(() => {
    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
  }, []);

  const triggerHop = useCallback(() => {
    if (reducedMotionRef.current || documentHiddenRef.current) return;
    if (hopTimerRef.current) clearTimeout(hopTimerRef.current);
    setIsHopping(false);
    // Schedule on next microtask/frame so repeated hops restart CSS animation cleanly
    requestAnimationFrame(() => {
      if (reducedMotionRef.current || documentHiddenRef.current) return;
      setIsHopping(true);
      hopTimerRef.current = setTimeout(() => {
        setIsHopping(false);
        hopTimerRef.current = null;
      }, 520);
    });
  }, []);

  // Core single-source-of-truth dispatch
  const dispatchBrain = useCallback(
    (event: BiyooBrainEvent) => {
      const prev = brainRef.current;
      const { context: next, effect } = reduceBiyooBrain(prev, event);
      brainRef.current = next;

      if (next.state !== prev.state) {
        setBrainState(next.state);
      }
      const nextExpr = getBrainExpression(next);
      if (nextExpr !== getBrainExpression(prev)) {
        setBaseExpression(nextExpr);
      }
      if (next.activeSection !== prev.activeSection) {
        setActiveSection(next.activeSection);
      }
      if (next.pointingArm !== prev.pointingArm) {
        setPointingArm(next.pointingArm);
      }
      if (next.bubbleMode !== prev.bubbleMode) {
        setBubbleMode(next.bubbleMode);
      }
      if (next.tourActive !== prev.tourActive) {
        setTourActive(next.tourActive);
      }
      if (next.tourStepIndex !== prev.tourStepIndex) {
        setTourStepIndex(next.tourStepIndex);
      }
      if (next.visitorRole !== prev.visitorRole) {
        setVisitorRole(next.visitorRole);
      }
      if (next.viewedProjects !== prev.viewedProjects) {
        setViewedProjects(next.viewedProjects);
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem('biyoo_viewed_sections', JSON.stringify(next.viewedProjects));
            localStorage.setItem('biyoo_viewed_sections', JSON.stringify(next.viewedProjects));
          } catch {
            // ignore
          }
        }
      }
      if (next.memoryCalloutsCount !== prev.memoryCalloutsCount) {
        setMemoryCalloutsCount(next.memoryCalloutsCount);
      }
      if (next.unpromptedBubblesCount !== prev.unpromptedBubblesCount) {
        setUnpromptedBubblesCount(next.unpromptedBubblesCount);
      }
      if (next.hasInteractedWithBiyoo !== prev.hasInteractedWithBiyoo) {
        setHasInteractedWithBiyoo(next.hasInteractedWithBiyoo);
      }
      if (next.doubleTapReminderCount !== prev.doubleTapReminderCount) {
        setDoubleTapReminderCount(next.doubleTapReminderCount);
      }
      if (next.doubleTapOpened !== prev.doubleTapOpened) {
        setDoubleTapOpened(next.doubleTapOpened);
      }

      if (next.state === 'dizzy' && next.dizzyUntil > 0) {
        if (prev.state !== 'dizzy' || prev.dizzyUntil !== next.dizzyUntil) {
          if (dizzyTimerRef.current) clearTimeout(dizzyTimerRef.current);
          const delayMs = Math.max(50, next.dizzyUntil - Date.now());
          dizzyTimerRef.current = setTimeout(() => {
            dizzyTimerRef.current = null;
            dispatchBrainRef.current({
              type: 'DIZZY_SETTLE',
              now: Date.now(),
              suppressDragChatter: isMobileViewport(),
            });
          }, delayMs);
        }
      } else if (dizzyTimerRef.current) {
        clearTimeout(dizzyTimerRef.current);
        dizzyTimerRef.current = null;
      }

      if (effect?.bubbleChanged) {
        // Dismiss old bubble timer/DOM before displaying new bubble
        clearBubbleTimer();
        if (next.bubble) {
          setBubbleText(null);
          setBubbleKey(next.bubbleId);
          setBubbleText(next.bubble);
          // Interactive onboarding / tour / engineer proof bubbles stay until user acts or dismisses
          if (next.bubbleMode === 'normal') {
            const baseAutoHideMs = isMobileViewport()
              ? MOBILE_BUBBLE_AUTO_HIDE_MS
              : BUBBLE_AUTO_HIDE_MS;
            const autoHideMs =
              idleScaleRef.current < 0.25
                ? Math.max(1200, baseAutoHideMs * idleScaleRef.current)
                : baseAutoHideMs;
            bubbleTimerRef.current = setTimeout(() => {
              dispatchBrainRef.current({ type: 'SPEECH_DISMISSED' });
            }, autoHideMs);
          }
        } else {
          setBubbleText(null);
        }
      }

      if (effect?.triggeredHop) {
        triggerHop();
      }

      if (effect?.actionLog) {
        appendLog(next.state, nextExpr, next.bubble, effect.actionLog);
      }

      return { context: next, effect };
    },
    [appendLog, clearBubbleTimer, triggerHop]
  );

  // Clean up timers on unmount
  useEffect(() => {
    dispatchBrainRef.current = dispatchBrain;
  }, [dispatchBrain]);

  useEffect(() => {
    return () => {
      clearBubbleTimer();
      if (hopTimerRef.current) clearTimeout(hopTimerRef.current);
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (tabAwayTimerRef.current) clearTimeout(tabAwayTimerRef.current);
      if (dizzyTimerRef.current) clearTimeout(dizzyTimerRef.current);
      if (eyeRafRef.current !== null) cancelAnimationFrame(eyeRafRef.current);
      if (dangleRafRef.current !== null) cancelAnimationFrame(dangleRafRef.current);
    };
  }, [clearBubbleTimer]);

  // Listen to prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      reducedMotionRef.current = e.matches;
      if (e.matches) {
        setIsHopping(false);
        setIsBlinking(false);
      }
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Listen to document.hidden (visibilitychange) — pause animations/timers while hidden,
  // and after 3s away set document.title to "Biyoo misses you" + curious; restore + happy on return
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const onVisibilityChange = () => {
      const hidden = document.hidden;
      setIsDocumentHidden(hidden);
      documentHiddenRef.current = hidden;

      if (hidden) {
        hiddenStartedAtRef.current = Date.now();
        if (eyeRafRef.current !== null) {
          cancelAnimationFrame(eyeRafRef.current);
          eyeRafRef.current = null;
        }
        if (tabAwayTimerRef.current) clearTimeout(tabAwayTimerRef.current);
        const delay = TAB_AWAY_DELAY_MS * idleScaleRef.current;
        tabAwayTimerRef.current = setTimeout(() => {
          wasTabAwayRef.current = true;
          if (document.title !== 'Biyoo misses you') {
            originalTitleRef.current = document.title || originalTitleRef.current;
          }
          document.title = 'Biyoo misses you';
          dispatchBrainRef.current({ type: 'TAB_AWAY', now: Date.now() });
          tabAwayTimerRef.current = null;
        }, delay);
      } else {
        if (tabAwayTimerRef.current) {
          clearTimeout(tabAwayTimerRef.current);
          tabAwayTimerRef.current = null;
        }
        if (hiddenStartedAtRef.current !== null) {
          const hiddenElapsed = Date.now() - hiddenStartedAtRef.current;
          lastActivityRef.current += hiddenElapsed;
          lastScrollTimeMsRef.current += hiddenElapsed;
          hiddenStartedAtRef.current = null;
        }
        if (wasTabAwayRef.current) {
          wasTabAwayRef.current = false;
          document.title = originalTitleRef.current || 'Sumit Mahajan';
          dispatchBrainRef.current({
            type: 'TAB_RETURN',
            now: Date.now(),
            idleScale: idleScaleRef.current,
          });
        }
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (tabAwayTimerRef.current) clearTimeout(tabAwayTimerRef.current);
    };
  }, []);

  // -----------------------------------------------------------------
  // Eye-follow: max 4px offset, eased, desktop pointer only, off on touch/reducedMotion/hidden
  // Zero useState per frame: updates CSS custom properties on puppetRootRef.
  // -----------------------------------------------------------------
  const applyEyeVars = useCallback((x: number, y: number) => {
    const el = puppetRootRef.current;
    if (!el) return;
    el.style.setProperty('--biyoo-eye-x', `${x.toFixed(2)}px`);
    el.style.setProperty('--biyoo-eye-y', `${y.toFixed(2)}px`);
  }, []);

  const resetEyeVars = useCallback(() => {
    if (eyeRafRef.current !== null) {
      cancelAnimationFrame(eyeRafRef.current);
      eyeRafRef.current = null;
    }
    eyeTargetRef.current = { x: 0, y: 0 };
    eyeCurrentRef.current = { x: 0, y: 0 };
    applyEyeVars(0, 0);
  }, [applyEyeVars]);

  const setPuppetRootRef = useCallback(
    (node: HTMLElement | null) => {
      puppetRootRef.current = node;
      if (node) {
        applyEyeVars(eyeCurrentRef.current.x, eyeCurrentRef.current.y);
      }
    },
    [applyEyeVars]
  );

  useEffect(() => {
    if (!enableEyeFollow || typeof window === 'undefined') return;

    const desktopPointerMql = window.matchMedia('(hover: hover) and (pointer: fine)');
    const isEyeFollowAllowed = () =>
      desktopPointerMql.matches &&
      !isTouchPointerRef.current &&
      !reducedMotionRef.current &&
      !documentHiddenRef.current &&
      brainRef.current.state !== 'sleeping' &&
      brainRef.current.state !== 'carried';

    if (!isEyeFollowAllowed()) {
      resetEyeVars();
    }

    const tickEyeFollow = () => {
      if (!isEyeFollowAllowed()) {
        resetEyeVars();
        return;
      }

      const cur = eyeCurrentRef.current;
      const tgt = eyeTargetRef.current;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;

      if (Math.abs(dx) < 0.02 && Math.abs(dy) < 0.02) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        applyEyeVars(cur.x, cur.y);
        eyeRafRef.current = null;
        return;
      }

      cur.x += dx * 0.14;
      cur.y += dy * 0.14;
      applyEyeVars(cur.x, cur.y);
      eyeRafRef.current = requestAnimationFrame(tickEyeFollow);
    };

    const startEyeLoop = () => {
      if (eyeRafRef.current === null && isEyeFollowAllowed()) {
        eyeRafRef.current = requestAnimationFrame(tickEyeFollow);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !desktopPointerMql.matches) {
        if (e.pointerType === 'touch') {
          isTouchPointerRef.current = true;
          resetEyeVars();
        }
        return;
      }

      isTouchPointerRef.current = false;
      if (!isEyeFollowAllowed() || !puppetRootRef.current) {
        resetEyeVars();
        return;
      }

      const rect = puppetRootRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < 1) {
        eyeTargetRef.current = { x: 0, y: 0 };
      } else {
        const norm = Math.min(1, dist / 360);
        const offsetMag = norm * MAX_EYE_OFFSET_PX;
        eyeTargetRef.current = {
          x: (dx / dist) * offsetMag,
          y: (dy / dist) * offsetMag,
        };
      }
      startEyeLoop();
    };

    const onTouchStart = () => {
      isTouchPointerRef.current = true;
      resetEyeVars();
    };

    const onPointerLeaveWindow = () => {
      eyeTargetRef.current = { x: 0, y: 0 };
      startEyeLoop();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('mouseleave', onPointerLeaveWindow);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
      if (eyeRafRef.current !== null) {
        cancelAnimationFrame(eyeRafRef.current);
        eyeRafRef.current = null;
      }
    };
  }, [applyEyeVars, enableEyeFollow, reducedMotion, isDocumentHidden, brainState, resetEyeVars]);

  // Reset eyes when entering sleeping state
  useEffect(() => {
    if (brainState === 'sleeping' || reducedMotion || isDocumentHidden) {
      resetEyeVars();
    }
  }, [brainState, reducedMotion, isDocumentHidden, resetEyeVars]);

  // -----------------------------------------------------------------
  // User Activity & Wake Listener (any input wakes sleeping/sleepy -> surprised)
  // -----------------------------------------------------------------
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const recordInput = (now: number) => {
      lastActivityRef.current = now;
      dispatchBrain({ type: 'USER_ACTIVITY', now });
    };

    const onPointerDown = () => recordInput(Date.now());
    const onKeyDown = () => recordInput(Date.now());
    const onTouchStart = () => recordInput(Date.now());
    const onWheel = () => recordInput(Date.now());
    const onPointerMove = (e: PointerEvent) => {
      const prev = lastPointerPosRef.current;
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
      if (!prev) return;
      if (Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 3) return;
      recordInput(Date.now());
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [dispatchBrain]);

  // -----------------------------------------------------------------
  // Idle Ladder & Hold Expiration Ticker
  // 20s -> curious, 45s -> sleepy, 90s -> sleeping
  // -----------------------------------------------------------------
  useEffect(() => {
    const tickIntervalMs = shouldTrackTicker ? 100 : 250;

    const timer = setInterval(() => {
      if (documentHiddenRef.current) return;
      const now = Date.now();
      const inactiveMs = Math.max(0, now - lastActivityRef.current);

      if (shouldTrackTicker) {
        setIdleSeconds(inactiveMs / 1000);
      }

      if (
        brainRef.current.state === 'dizzy' &&
        brainRef.current.dizzyUntil > 0 &&
        now >= brainRef.current.dizzyUntil
      ) {
        dispatchBrain({
          type: 'DIZZY_SETTLE',
          now,
          suppressDragChatter: isMobileViewport(),
        });
      }

      if (
        brainRef.current.userHoldUntil > 0 &&
        now >= brainRef.current.userHoldUntil &&
        brainRef.current.source === 'user'
      ) {
        dispatchBrain({ type: 'HOLD_EXPIRED', now });
      }

      const mobileView = isMobileViewport();
      const reminderCooldownElapsed =
        brainRef.current.lastDoubleTapReminderAt === 0 ||
        now - brainRef.current.lastDoubleTapReminderAt >=
          DOUBLE_TAP_REMINDER_DELAY_MS * idleScaleRef.current;
      const canShowDoubleTapReminder =
        enablePageObservers &&
        mobileView &&
        inactiveMs >= DOUBLE_TAP_REMINDER_DELAY_MS * idleScaleRef.current &&
        reminderCooldownElapsed &&
        !brainRef.current.quietMode &&
        !brainRef.current.qaActive &&
        !brainRef.current.tourActive &&
        brainRef.current.state !== 'carried' &&
        brainRef.current.state !== 'dizzy' &&
        brainRef.current.bubble === null &&
        !brainRef.current.doubleTapOpened &&
        brainRef.current.doubleTapReminderCount < MAX_DOUBLE_TAP_REMINDERS_PER_VISIT &&
        !isSoundToastVisibleInDom();

      dispatchBrain({
        type: 'IDLE_TICK',
        inactiveMs,
        now,
        idleScale: idleScaleRef.current,
        suppressSleepyBubble: canShowDoubleTapReminder,
      });

      if (canShowDoubleTapReminder) {
        dispatchBrain({
          type: 'DOUBLE_TAP_REMINDER',
          now,
        });
      }

      // First visit (~6s idle on hero, never on return visits)
      if (
        enableSessionGreetings &&
        enablePageObservers &&
        typeof window !== 'undefined' &&
        window.scrollY < 160 &&
        inactiveMs >= HERO_INTENT_DELAY_MS * idleScaleRef.current &&
        !brainRef.current.intentPrompted &&
        !brainRef.current.intentDismissed
      ) {
        dispatchBrain({
          type: 'HERO_INTENT_PROMPT',
          now,
          idleScale: idleScaleRef.current,
        });
      }

      // Linger sensor: [data-biyoo-linger] > 50% visible with no scroll for 10s
      if (enablePageObservers && typeof document !== 'undefined') {
        const timeSinceScroll = now - lastScrollTimeMsRef.current;
        if (timeSinceScroll >= LINGER_DURATION_MS * idleScaleRef.current) {
          const lingerEls = document.querySelectorAll('[data-biyoo-linger]');
          let bestEl: Element | null = null;
          let bestArea = 0;

          for (let i = 0; i < lingerEls.length; i++) {
            const el = lingerEls[i];
            if (lingerHandledElementRef.current === el) continue;
            const rect = el.getBoundingClientRect();
            const visH = Math.max(0, Math.min(window.innerHeight, rect.bottom) - Math.max(0, rect.top));
            const visW = Math.max(0, Math.min(window.innerWidth, rect.right) - Math.max(0, rect.left));
            const ratio = Math.max(
              rect.height > 0 ? visH / rect.height : 0,
              window.innerHeight > 0 ? visH / window.innerHeight : 0
            );
            const area = visH * visW;
            if (ratio >= LINGER_VISIBILITY_RATIO && area > bestArea) {
              bestArea = area;
              bestEl = el;
            }
          }

          if (bestEl) {
            const res = dispatchBrain({
              type: 'LINGER',
              now,
              idleScale: idleScaleRef.current,
            });
            if (!res.effect?.bubbleSuppressedByCooldown) {
              lingerHandledElementRef.current = bestEl;
            }
          }
        }
      }
    }, tickIntervalMs);

    return () => clearInterval(timer);
  }, [dispatchBrain, enablePageObservers, enableSessionGreetings, shouldTrackTicker]);

  // -----------------------------------------------------------------
  // Cursor-Still Pointing Sensor (2.5s still over [data-biyoo-point], desktop pointer only)
  // -----------------------------------------------------------------
  useEffect(() => {
    if (!enablePageObservers || typeof window === 'undefined') return;

    const desktopPointerMql = window.matchMedia('(hover: hover) and (pointer: fine)');

    const clearHover = () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      hoverTargetRef.current = null;
      dispatchBrain({ type: 'CLEAR_POINTING_ARM' });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !desktopPointerMql.matches || documentHiddenRef.current) {
        if (e.pointerType === 'touch') clearHover();
        return;
      }

      if (brainRef.current.pointingArm) {
        const dx = Math.abs(e.clientX - hoverPosRef.current.x);
        const dy = Math.abs(e.clientY - hoverPosRef.current.y);
        if (dx > 12 || dy > 12) {
          dispatchBrain({ type: 'CLEAR_POINTING_ARM' });
        }
      }

      const target = (e.target as Element | null)?.closest('[data-biyoo-point]');
      if (target) {
        if (hoverTargetRef.current !== target) {
          hoverTargetRef.current = target;
          hoverPosRef.current = { x: e.clientX, y: e.clientY };
          if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);

          const stillDelay = CURSOR_STILL_DELAY_MS * idleScaleRef.current;
          hoverTimerRef.current = setTimeout(() => {
            if (documentHiddenRef.current) return;
            const targetRect = target.getBoundingClientRect();
            const targetCenterX = targetRect.left + targetRect.width / 2;
            const stageEl =
              puppetRootRef.current ||
              document.querySelector('[data-testid="puppet-stage"]') ||
              document.querySelector('[data-testid="biyoo-live-puppet"]');
            const stageCenterX = stageEl
              ? stageEl.getBoundingClientRect().left + stageEl.getBoundingClientRect().width / 2
              : window.innerWidth * 0.9;
            const arm: 'left' | 'right' = targetCenterX < stageCenterX ? 'left' : 'right';
            dispatchBrain({
              type: 'CURSOR_STILL',
              arm,
              now: Date.now(),
              idleScale: idleScaleRef.current,
            });
          }, stillDelay);
        }
      } else {
        clearHover();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', clearHover, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', clearHover);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, [dispatchBrain, enablePageObservers]);

  // -----------------------------------------------------------------
  // Late-Night (00:00-04:59 + biyoo_fake_hour) & Return Visitor (localStorage only)
  // -----------------------------------------------------------------
  useEffect(() => {
    if (!enableSessionGreetings || typeof window === 'undefined') return;

    // Seed visit count, remembered role, and local viewed projects immediately on mount
    try {
      const rawCount = localStorage.getItem('biyoo_visit_count');
      const parsedCount = rawCount ? parseInt(rawCount, 10) : 0;
      const prevCount = !isNaN(parsedCount) && parsedCount > 0 ? parsedCount : 0;
      const storedRole = localStorage.getItem('biyoo_visitor_role');
      const role =
        storedRole === 'recruiter' || storedRole === 'engineer' || storedRole === 'just-looking'
          ? storedRole
          : null;
      const dismissed = localStorage.getItem('biyoo_intent_dismissed') === 'true';
      let viewed: BiyooProjectId[] = [];
      const sameSession = sessionStorage.getItem('biyoo_return_session_checked') === 'true';
      const effectiveVisitCount = sameSession ? Math.max(1, prevCount) : prevCount + 1;
      if (sameSession) {
        const rawViewed = sessionStorage.getItem('biyoo_viewed_sections');
        if (rawViewed) {
          const parsed = JSON.parse(rawViewed);
          if (Array.isArray(parsed)) {
            viewed = parsed.filter(
              (x): x is BiyooProjectId =>
                x === 'edge-cloud' || x === 'ratify' || x === 'iac-verifier'
            );
          }
        }
      }
      dispatchBrain({
        type: 'SESSION_INFO',
        visitCount: effectiveVisitCount,
        visitorRole: role,
        intentDismissed: dismissed,
        viewedProjects: viewed,
        doubleTapOpened: readDoubleTapOpened(),
      });
    } catch {
      dispatchBrain({
        type: 'SESSION_INFO',
        visitCount: 1,
        doubleTapOpened: readDoubleTapOpened(),
      });
    }

    const timer = setTimeout(() => {
      if (documentHiddenRef.current) return;

      let fakeHour: number | null = null;
      try {
        const isTestEnv =
          process.env.NODE_ENV !== 'production' ||
          window.location.pathname.startsWith('/biyoo-test');
        if (isTestEnv) {
          const fh = new URLSearchParams(window.location.search).get('fakeHour');
          if (fh !== null) {
            const parsed = parseInt(fh, 10);
            if (!isNaN(parsed)) fakeHour = parsed;
          }
        }
        const sessionFh = sessionStorage.getItem('biyoo_fake_hour');
        if (sessionFh !== null) {
          const parsed = parseInt(sessionFh, 10);
          if (!isNaN(parsed)) fakeHour = parsed;
        }
      } catch {
        // ignore
      }

      const currentHour = fakeHour !== null ? fakeHour : new Date().getHours();
      const isLateNight = currentHour >= 0 && currentHour <= 4;

      let lateNightFired = false;
      let lateNightChecked = false;
      try {
        lateNightChecked = sessionStorage.getItem('biyoo_late_night_checked') === 'true';
      } catch {
        // ignore
      }

      if (isLateNight && !lateNightChecked) {
        try {
          sessionStorage.setItem('biyoo_late_night_checked', 'true');
        } catch {
          // ignore
        }
        const res = dispatchBrain({
          type: 'LATE_NIGHT',
          now: Date.now(),
          idleScale: idleScaleRef.current,
        });
        if (!res.effect?.bubbleSuppressedByCooldown) {
          lateNightFired = true;
        }
      }

      let returnSessionChecked = false;
      try {
        returnSessionChecked = sessionStorage.getItem('biyoo_return_session_checked') === 'true';
      } catch {
        // ignore
      }

      if (!returnSessionChecked) {
        try {
          sessionStorage.setItem('biyoo_return_session_checked', 'true');
          const rawCount = localStorage.getItem('biyoo_visit_count');
          const count = rawCount ? parseInt(rawCount, 10) : 0;
          const newCount = (isNaN(count) ? 0 : count) + 1;
          localStorage.setItem('biyoo_visit_count', String(newCount));
          dispatchBrain({ type: 'SESSION_INFO', visitCount: newCount });

          if (!lateNightFired && newCount >= 2) {
            dispatchBrain({
              type: 'RETURN_VISITOR',
              visitCount: newCount,
              now: Date.now(),
              idleScale: idleScaleRef.current,
            });
          }
        } catch {
          // ignore
        }
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [dispatchBrain, enableSessionGreetings]);

  // -----------------------------------------------------------------
  // Scroll-to-Bottom & Return-to-Top Sensors
  // -----------------------------------------------------------------
  useEffect(() => {
    if (!enablePageObservers || typeof window === 'undefined') return;

    let maxVisitedPct = 0;
    let wasAtBottom = false;
    let wasAtTop = window.scrollY <= 40;

    const onScroll = () => {
      if (documentHiddenRef.current) return;
      const now = Date.now();
      const perfNow = performance.now();
      lastActivityRef.current = now;
      lastScrollTimeMsRef.current = now;
      lingerHandledElementRef.current = null;

      if (
        brainRef.current.state === 'sleeping' ||
        (brainRef.current.state === 'sleepy' && brainRef.current.idleStagesFired.sleepy)
      ) {
        dispatchBrain({ type: 'WAKE_INPUT', now });
        return;
      }

      const scrollY = window.scrollY;
      if (lastScrollPerfTimeRef.current === 0) {
        lastScrollPerfTimeRef.current = perfNow;
        lastScrollYRef.current = scrollY;
      } else {
        const dy = Math.abs(scrollY - lastScrollYRef.current);
        const dt = perfNow - lastScrollPerfTimeRef.current;
        lastScrollPerfTimeRef.current = perfNow;
        lastScrollYRef.current = scrollY;

        if (dt >= 2) {
          const speed = (dy / dt) * 1000;
          if (speed > 2000) {
            lastFastScrollPerfRef.current = perfNow;
          }
          if (speed > FAST_SCROLL_SPEED_THRESHOLD_PX_PER_SEC) {
            if (fastScrollStartRef.current === 0) {
              fastScrollStartRef.current = perfNow;
            } else if (perfNow - fastScrollStartRef.current >= FAST_SCROLL_SUSTAINED_MS * idleScaleRef.current) {
              fastScrollStartRef.current = 0;
              lastFastScrollPerfRef.current = perfNow;
              dispatchBrain({ type: 'FAST_SCROLL', now, idleScale: idleScaleRef.current });
            }
          } else if (speed < 1000 || dt > 200) {
            fastScrollStartRef.current = 0;
          }
        }
      }

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll < 120) return;

      const pct = scrollY / maxScroll;
      maxVisitedPct = Math.max(maxVisitedPct, pct);

      // Scroll to bottom (only at the very bottom footer/epilogue so #contact gets its own SECTION_ENTER)
      if (pct >= 0.985 && !wasAtBottom) {
        wasAtBottom = true;
        wasAtTop = false;
        dispatchBrain({ type: 'SCROLL_TO_BOTTOM', now });
        return;
      }
      if (pct < 0.82) {
        wasAtBottom = false;
      }

      // Return to top (only after visiting down >= 22%)
      if (scrollY <= 40 && !wasAtTop && maxVisitedPct >= 0.22) {
        wasAtTop = true;
        maxVisitedPct = 0;
        dispatchBrain({ type: 'RETURN_TO_TOP', now });
      } else if (scrollY > 120) {
        wasAtTop = false;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [dispatchBrain, enablePageObservers]);

  // -----------------------------------------------------------------
  // IntersectionObserver for Hero / Each Project / Skills / Contact
  // -----------------------------------------------------------------
  useEffect(() => {
    if (!enablePageObservers || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observedEls = new Map<BiyooSectionId, HTMLElement>();
    let currentDominant: BiyooSectionId | null = window.scrollY < 150 ? 'hero' : null;

    const evaluateDominantSection = () => {
      const vh = Math.max(1, window.innerHeight);
      let bestId: BiyooSectionId | null = null;
      let bestCoverage = 0;

      observedEls.forEach((el, id) => {
        const rect = el.getBoundingClientRect();
        if (rect.height <= 0 || rect.width <= 0) return;
        const visibleHeight = Math.max(0, Math.min(vh, rect.bottom) - Math.max(0, rect.top));
        const coverage = visibleHeight / vh;
        if (coverage > bestCoverage) {
          bestCoverage = coverage;
          bestId = id;
        }
      });

      if (bestId && bestCoverage >= 0.22 && bestId !== currentDominant) {
        currentDominant = bestId;
        dispatchBrain({
          type: 'SECTION_ENTER',
          section: bestId,
          now: Date.now(),
        });
      }
    };

    const observer = new IntersectionObserver(
      () => {
        if (documentHiddenRef.current) return;
        const perfNow = performance.now();
        if (
          fastScrollStartRef.current !== 0 ||
          (lastFastScrollPerfRef.current > 0 && perfNow - lastFastScrollPerfRef.current < 800)
        ) {
          return;
        }
        evaluateDominantSection();
      },
      {
        threshold: [0, 0.15, 0.3, 0.5, 0.75],
      }
    );

    const observeAllTargets = () => {
      Object.entries(OBSERVED_SECTION_MAP).forEach(([domId, sectionId]) => {
        const el = document.getElementById(domId);
        if (el && observedEls.get(sectionId) !== el) {
          observedEls.set(sectionId, el);
          observer.observe(el);
        }
      });
    };

    observeAllTargets();

    // Watch for DeferredWorlds dynamic client mounts
    const mutationObserver = new MutationObserver(() => {
      observeAllTargets();
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [dispatchBrain, enablePageObservers]);

  // Listen to explicit user-submission custom events (e.g. ContactForm sent)
  // Passive scroll-demo completions from viz canvases do not override Brain v1 section states
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onAction = (e: Event) => {
      const d = (e as CustomEvent<{ state?: string; line?: string | null }>).detail;
      if (!d?.state) return;
      if (d.line !== 'Message sent. The story continues.') return;

      lastActivityRef.current = Date.now();
      dispatchBrain({
        type: 'EXTERNAL_ACTION',
        state: 'happy',
        line: d.line,
        now: Date.now(),
      });
    };

    window.addEventListener('biyoo:action', onAction);
    return () => window.removeEventListener('biyoo:action', onAction);
  }, [dispatchBrain]);

  // Listen to proof/repo/benchmark/recording link opens -> proud mood
  useEffect(() => {
    if (!enablePageObservers || typeof document === 'undefined') return;
    const onDocumentClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      const isProofLink =
        anchor.hasAttribute('data-biyoo-proof-link') ||
        anchor.getAttribute('data-testid') === 'biyoo-qa-receipt-link' ||
        href === '#ratify-recording' ||
        href.includes('github.com/SumitMahajan11/');
      if (!isProofLink) return;
      lastActivityRef.current = Date.now();
      dispatchBrain({
        type: 'PROOF_LINK_OPENED',
        now: Date.now(),
        idleScale: idleScaleRef.current,
      });
    };
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, [dispatchBrain, enablePageObservers]);

  // -----------------------------------------------------------------
  // Random natural blink (3-6s), paused when sleeping / hidden / reducedMotion
  // -----------------------------------------------------------------
  const triggerBlink = useCallback(() => {
    if (
      brainRef.current.state === 'sleeping' ||
      brainRef.current.state === 'carried' ||
      brainRef.current.state === 'dizzy' ||
      documentHiddenRef.current ||
      reducedMotionRef.current
    ) {
      return;
    }

    const now = Date.now();
    const prevTime =
      blinkHistoryRef.current.length > 0
        ? blinkHistoryRef.current[blinkHistoryRef.current.length - 1].timestamp
        : now;
    blinkHistoryRef.current = [
      ...blinkHistoryRef.current.slice(-99),
      { timestamp: now, isoString: new Date(now).toISOString(), deltaMs: now - prevTime },
    ];
    if (shouldTrackTicker) {
      setBlinkHistory([...blinkHistoryRef.current]);
    }

    setIsBlinking(true);
    if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    blinkTimerRef.current = setTimeout(() => {
      setIsBlinking(false);
      blinkTimerRef.current = null;
    }, 120);
  }, [shouldTrackTicker]);

  useEffect(() => {
    if (isDocumentHidden || reducedMotion) return;
    let timer: ReturnType<typeof setTimeout>;

    const schedule = () => {
      const delay = 3000 + Math.random() * 3000;
      timer = setTimeout(() => {
        triggerBlink();
        schedule();
      }, delay);
    };

    schedule();
    return () => clearTimeout(timer);
  }, [isDocumentHidden, reducedMotion, triggerBlink]);

  // -----------------------------------------------------------------
  // Public Control API
  // -----------------------------------------------------------------
  const toggleQuietMode = useCallback(() => {
    setQuietModeState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('biyoo_quiet_mode', JSON.stringify(next));
      } catch {
        // ignore
      }
      dispatchBrain({ type: 'SET_QUIET_MODE', quiet: next, now: Date.now() });
      return next;
    });
  }, [dispatchBrain]);

  const setQuietMode = useCallback(
    (val: boolean) => {
      setQuietModeState(val);
      try {
        localStorage.setItem('biyoo_quiet_mode', JSON.stringify(val));
      } catch {
        // ignore
      }
      dispatchBrain({ type: 'SET_QUIET_MODE', quiet: val, now: Date.now() });
    },
    [dispatchBrain]
  );

  const dismissBubble = useCallback(() => {
    clearBubbleTimer();
    dispatchBrain({ type: 'SPEECH_DISMISSED', userInitiated: true });
  }, [clearBubbleTimer, dispatchBrain]);

  const triggerClick = useCallback(
    (suppressBubble = false) => {
      const now = Date.now();
      lastActivityRef.current = now;
      return dispatchBrain({ type: 'CLICK', now, suppressBubble });
    },
    [dispatchBrain]
  );

  const markDoubleTapOpened = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('biyoo_double_tap_opened', 'true');
      } catch {
        // ignore storage failures; in-memory brain flag remains set for this visit
      }
    }
    dispatchBrain({ type: 'DOUBLE_TAP_OPENED' });
  }, [dispatchBrain]);

  const setQaActive = useCallback(
    (active: boolean) => {
      const now = Date.now();
      lastActivityRef.current = now;
      dispatchBrain({ type: active ? 'QA_OPEN' : 'QA_CLOSE', now });
    },
    [dispatchBrain]
  );

  // -----------------------------------------------------------------
  // Drag velocity CSS vars (arms/feet dangle & tilt, zero per-frame useState)
  // -----------------------------------------------------------------
  const applyDragVars = useCallback(
    (tiltDeg: number, armLDeg: number, armRDeg: number, footLDeg: number, footRDeg: number) => {
      const el = puppetRootRef.current;
      if (!el) return;
      el.style.setProperty('--biyoo-drag-tilt', `${tiltDeg.toFixed(2)}deg`);
      el.style.setProperty('--biyoo-arm-l-dangle', `${armLDeg.toFixed(2)}deg`);
      el.style.setProperty('--biyoo-arm-r-dangle', `${armRDeg.toFixed(2)}deg`);
      el.style.setProperty('--biyoo-foot-l-dangle', `${footLDeg.toFixed(2)}deg`);
      el.style.setProperty('--biyoo-foot-r-dangle', `${footRDeg.toFixed(2)}deg`);
    },
    []
  );

  const resetDragVars = useCallback(() => {
    if (dangleRafRef.current !== null) {
      cancelAnimationFrame(dangleRafRef.current);
      dangleRafRef.current = null;
    }
    dangleTargetVelRef.current = { vx: 0, vy: 0 };
    dangleCurrentRef.current = { vx: 0, vy: 0, phase: 0 };
    applyDragVars(0, 0, 0, 0, 0);
  }, [applyDragVars]);

  useEffect(() => {
    if (reducedMotion || isDocumentHidden) {
      resetDragVars();
    }
  }, [reducedMotion, isDocumentHidden, resetDragVars]);

  const startDangleLoop = useCallback(() => {
    if (reducedMotionRef.current || documentHiddenRef.current) {
      resetDragVars();
      return;
    }
    if (dangleRafRef.current !== null) return;

    const step = () => {
      if (
        brainRef.current.state !== 'carried' ||
        reducedMotionRef.current ||
        documentHiddenRef.current
      ) {
        resetDragVars();
        return;
      }

      const cur = dangleCurrentRef.current;
      const tgt = dangleTargetVelRef.current;
      // Ease velocity toward target and decay target toward 0
      cur.vx += (tgt.vx - cur.vx) * 0.25;
      cur.vy += (tgt.vy - cur.vy) * 0.25;
      tgt.vx *= 0.82;
      tgt.vy *= 0.82;
      cur.phase += 0.14;

      const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
      const tilt = clamp(cur.vx * 0.012, -9, 9);
      const sway = Math.sin(cur.phase) * 3.5;
      const vxSwing = clamp(-cur.vx * 0.028, -28, 28);
      const vyLift = clamp(cur.vy * 0.018, -14, 16);

      const armL = clamp(14 + vxSwing + vyLift + sway, -38, 42);
      const armR = clamp(-14 + vxSwing - vyLift - sway, -42, 38);
      const footL = clamp(vxSwing * 0.72 + sway * 1.1, -24, 24);
      const footR = clamp(vxSwing * 0.72 - sway * 1.1, -24, 24);

      applyDragVars(tilt, armL, armR, footL, footR);
      dangleRafRef.current = requestAnimationFrame(step);
    };

    dangleRafRef.current = requestAnimationFrame(step);
  }, [applyDragVars, resetDragVars]);

  const startGrab = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    resetEyeVars();
    const res = dispatchBrain({
      type: 'GRAB_START',
      now,
      suppressDragChatter: isMobileViewport(),
    });
    startDangleLoop();
    return res;
  }, [dispatchBrain, resetEyeVars, startDangleLoop]);

  const pushDragVelocity = useCallback((vx: number, vy: number) => {
    if (reducedMotionRef.current || documentHiddenRef.current) return;
    dangleTargetVelRef.current = { vx, vy };
  }, []);

  const dropGrab = useCallback(
    (dropTarget: BiyooDropTarget = null) => {
      const now = Date.now();
      lastActivityRef.current = now;
      resetDragVars();
      return dispatchBrain({
        type: 'DRAG_DROP',
        now,
        dropTarget,
        suppressDragChatter: isMobileViewport(),
      });
    },
    [dispatchBrain, resetDragVars]
  );

  const cancelGrab = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    resetDragVars();
    return dispatchBrain({ type: 'DRAG_CANCEL', now });
  }, [dispatchBrain, resetDragVars]);

  const recordKeyboardMove = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    return dispatchBrain({ type: 'POSITION_MOVE', now });
  }, [dispatchBrain]);

  const setExpression = useCallback(
    (expr: BiyooExpressionName) => {
      const mapped: BiyooBrainState =
        expr === 'happy'
          ? 'happy'
          : expr === 'excited'
          ? 'excited'
          : expr === 'proud'
          ? 'proud'
          : expr === 'surprised'
          ? 'surprised'
          : expr === 'confused'
          ? 'thinking'
          : expr === 'sleepy'
          ? 'sleepy'
          : expr === 'sleeping'
          ? 'sleeping'
          : expr === 'curious'
          ? 'curious'
          : expr === 'smug'
          ? 'smug'
          : expr === 'deadpan'
          ? 'deadpan'
          : expr === 'annoyed'
          ? 'annoyed'
          : expr === 'worried'
          ? 'worried'
          : expr === 'suspicious'
          ? 'suspicious'
          : expr === 'embarrassed'
          ? 'embarrassed'
          : expr === 'dizzy'
          ? 'dizzy'
          : 'idle';
      dispatchBrain({
        type: 'QA_STATE',
        state: mapped,
        now: Date.now(),
      });
    },
    [dispatchBrain]
  );

  const forceBrainState = useCallback(
    (
      state: BiyooBrainState,
      line?: string | null,
      arm?: 'left' | 'right' | null,
      bypassCooldown = true
    ) => {
      const now = Date.now();
      return dispatchBrain({
        type: 'FORCE_STATE',
        state,
        line,
        arm,
        now,
        bypassCooldown,
      });
    },
    [dispatchBrain]
  );

  // Compatibility helpers for /biyoo-test
  const forceState = useCallback(
    (
      name: BiyooExpressionName,
      bubbleMsg?: string | null,
      arm?: 'left' | 'right' | null,
      force = false
    ) => {
      const mapped: BiyooBrainState =
        name === 'happy'
          ? 'happy'
          : name === 'excited'
          ? 'excited'
          : name === 'proud'
          ? 'proud'
          : name === 'surprised'
          ? 'surprised'
          : name === 'confused'
          ? 'thinking'
          : name === 'sleepy'
          ? 'sleepy'
          : name === 'sleeping'
          ? 'sleeping'
          : name === 'curious'
          ? 'curious'
          : name === 'annoyed'
          ? 'annoyed'
          : name === 'dizzy'
          ? 'dizzy'
          : name === 'smug'
          ? 'smug'
          : name === 'embarrassed'
          ? 'embarrassed'
          : name === 'worried'
          ? 'worried'
          : name === 'suspicious'
          ? 'suspicious'
          : name === 'deadpan'
          ? 'deadpan'
          : 'idle';
      return dispatchBrain({
        type: 'FORCE_STATE',
        state: mapped,
        expression: name,
        line: bubbleMsg,
        arm,
        now: Date.now(),
        bypassCooldown: force,
      });
    },
    [dispatchBrain]
  );

  const triggerWakeSequence = useCallback(() => {
    dispatchBrain({ type: 'FORCE_STATE', state: 'sleeping', line: null, now: Date.now(), bypassCooldown: true });
    return dispatchBrain({ type: 'WAKE_INPUT', now: Date.now() });
  }, [dispatchBrain]);

  const triggerReactionBubble = useCallback(
    (text: string) => {
      return dispatchBrain({
        type: 'FORCE_STATE',
        state: 'curious',
        line: text,
        now: Date.now(),
        bypassCooldown: false,
      });
    },
    [dispatchBrain]
  );

  const selectVisitorRole = useCallback(
    (role: BiyooVisitorRole, fromPanel = false) => {
      const now = Date.now();
      lastActivityRef.current = now;
      try {
        localStorage.setItem('biyoo_visitor_role', role);
        localStorage.removeItem('biyoo_intent_dismissed');
      } catch {
        // ignore
      }
      return dispatchBrain({ type: 'SET_VISITOR_ROLE', role, now, fromPanel });
    },
    [dispatchBrain]
  );

  const dismissIntentPrompt = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    try {
      localStorage.setItem('biyoo_intent_dismissed', 'true');
    } catch {
      // ignore
    }
    return dispatchBrain({ type: 'DISMISS_INTENT_PROMPT', now });
  }, [dispatchBrain]);

  const startTour = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    return dispatchBrain({ type: 'TOUR_START', now });
  }, [dispatchBrain]);

  const nextTourStep = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    return dispatchBrain({ type: 'TOUR_NEXT', now });
  }, [dispatchBrain]);

  const exitTour = useCallback(
    (reason: 'skip' | 'exit' = 'exit') => {
      const now = Date.now();
      lastActivityRef.current = now;
      return dispatchBrain({ type: 'TOUR_EXIT', now, reason });
    },
    [dispatchBrain]
  );

  const recordProofOpened = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    return dispatchBrain({
      type: 'PROOF_LINK_OPENED',
      now,
      idleScale: idleScaleRef.current,
    });
  }, [dispatchBrain]);

  const triggerShowMeSection = useCallback(
    (sectionId: BiyooSectionId, arm: 'left' | 'right' = 'left') => {
      const now = Date.now();
      lastActivityRef.current = now;
      return dispatchBrain({ type: 'SHOW_ME_SECTION', sectionId, arm, now });
    },
    [dispatchBrain]
  );

  const triggerEasterEgg = useCallback(
    (egg: '7-clicks' | 'konami') => {
      const now = Date.now();
      lastActivityRef.current = now;
      return dispatchBrain({
        type: 'EASTER_EGG',
        egg,
        now,
        idleScale: idleScaleRef.current,
      });
    },
    [dispatchBrain]
  );

  const resetInactivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    dispatchBrain({ type: 'USER_ACTIVITY', now: Date.now() });
    dispatchBrain({ type: 'FORCE_STATE', state: 'idle', line: null, now: Date.now(), bypassCooldown: true });
  }, [dispatchBrain]);

  const currentExpression: BiyooExpressionName =
    isBlinking &&
    brainState !== 'sleeping' &&
    brainState !== 'carried' &&
    brainState !== 'dizzy' &&
    brainState !== 'proud' &&
    brainState !== 'excited'
      ? 'blink'
      : baseExpression;
  const faceParams: BiyooFaceParams = BIYOO_PRESETS[currentExpression];

  return {
    // Primary Brain v1 state & refs
    brainState,
    currentExpression,
    faceParams,
    activeSection,
    currentMoodSection: activeSection,
    bubbleText,
    bubbleKey,
    isHopping,
    isCarried: brainState === 'carried',
    isSleeping: brainState === 'sleeping',
    isPaused: isDocumentHidden,
    pointingArm,
    quietMode,
    reducedMotion,
    idleSeconds,
    idleScale,
    bubbleMode,
    tourActive,
    tourStepIndex,
    visitorRole,
    viewedProjects,
    memoryCalloutsCount,
    unpromptedBubblesCount,
    hasInteractedWithBiyoo,
    doubleTapReminderCount,
    doubleTapOpened,

    // Actions
    setPuppetRootRef,
    triggerClick,
    markDoubleTapOpened,
    dismissBubble,
    toggleQuietMode,
    setQuietMode,
    setIdleScale,
    setReducedMotion,
    setQaActive,
    setExpression,
    forceBrainState,
    dispatchBrain,
    startGrab,
    pushDragVelocity,
    dropGrab,
    cancelGrab,
    recordKeyboardMove,
    selectVisitorRole,
    dismissIntentPrompt,
    startTour,
    nextTourStep,
    exitTour,
    recordProofOpened,
    triggerShowMeSection,
    triggerEasterEgg,
    getGrabCount: () => brainRef.current.grabTimestamps.length,

    // Testbench compatibility
    logEntries,
    blinkHistory,
    triggerBlink,
    triggerHop,
    triggerWakeSequence,
    triggerReactionBubble,
    resetInactivity,
    forceState,
    simulateTabAway: () => {
      setIsDocumentHidden(true);
      documentHiddenRef.current = true;
      if (typeof document !== 'undefined') {
        if (document.title !== 'Biyoo misses you') {
          originalTitleRef.current = document.title || originalTitleRef.current;
        }
        document.title = 'Biyoo misses you';
      }
      wasTabAwayRef.current = true;
      dispatchBrain({ type: 'TAB_AWAY', now: Date.now() });
    },
    simulateTabReturn: () => {
      setIsDocumentHidden(false);
      documentHiddenRef.current = false;
      if (typeof document !== 'undefined') {
        document.title = originalTitleRef.current || 'Sumit Mahajan';
      }
      wasTabAwayRef.current = false;
      dispatchBrain({ type: 'TAB_RETURN', now: Date.now(), idleScale: idleScaleRef.current });
    },
    triggerFastScroll: (() =>
      dispatchBrain({ type: 'FAST_SCROLL', now: Date.now(), idleScale: idleScaleRef.current })) as (
      speed?: number,
      sustainedMs?: number,
      force?: boolean
    ) => ReturnType<typeof dispatchBrain>,
    triggerLinger: (() =>
      dispatchBrain({ type: 'LINGER', now: Date.now(), idleScale: idleScaleRef.current })) as (
      line?: string,
      ratio?: number,
      force?: boolean
    ) => ReturnType<typeof dispatchBrain>,
    triggerCursorStill: ((arm: 'left' | 'right' = 'left') =>
      dispatchBrain({
        type: 'CURSOR_STILL',
        arm,
        now: Date.now(),
        idleScale: idleScaleRef.current,
      })) as (arm?: 'left' | 'right', targetName?: string, force?: boolean) => ReturnType<typeof dispatchBrain>,
    triggerSkipBottom: (() =>
      dispatchBrain({ type: 'SCROLL_TO_BOTTOM', now: Date.now() })) as (
      pct?: number,
      elapsedSec?: number,
      force?: boolean
    ) => ReturnType<typeof dispatchBrain>,
  };
}
