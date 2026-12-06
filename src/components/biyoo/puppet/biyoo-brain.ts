/**
 * Biyoo Brain v1 — Single Source of Truth State Machine
 *
 * States: idle, curious, happy, surprised, thinking, sleepy, sleeping
 * Priority: User-triggered events ALWAYS override idle events.
 * Speech: 1 bubble at a time, 8s cooldown, dismiss old bubble before showing new one.
 * Idle ladder: 20s -> curious, 45s -> sleepy, 90s -> sleeping.
 * Wake: any input while sleepy/sleeping wakes with a surprised reaction.
 */

import type { BiyooExpressionName } from './types';
import { pickBiyooLine, type BiyooLineKey, type BiyooSectionId } from '../biyooLines';

export type BiyooBrainState =
  | 'idle'
  | 'curious'
  | 'happy'
  | 'surprised'
  | 'thinking'
  | 'sleepy'
  | 'sleeping';

export const BIYOO_BRAIN_STATES: readonly BiyooBrainState[] = [
  'idle',
  'curious',
  'happy',
  'surprised',
  'thinking',
  'sleepy',
  'sleeping',
] as const;

export const BRAIN_STATE_TO_EXPRESSION: Record<BiyooBrainState, BiyooExpressionName> = {
  idle: 'neutral',
  curious: 'curious',
  happy: 'happy',
  surprised: 'surprised',
  thinking: 'confused',
  sleepy: 'sleepy',
  sleeping: 'sleeping',
};

export const SECTION_TO_BRAIN_STATE: Record<BiyooSectionId, BiyooBrainState> = {
  hero: 'idle',
  scenarios: 'curious',
  'edge-cloud': 'happy',
  ratify: 'thinking',
  'iac-verifier': 'curious',
  'side-quests': 'curious',
  skills: 'thinking',
  contact: 'happy',
};

export const IDLE_LADDER_CURIOUS_MS = 20_000;
export const IDLE_LADDER_SLEEPY_MS = 45_000;
export const IDLE_LADDER_SLEEPING_MS = 90_000;
export const BUBBLE_COOLDOWN_MS = 8_000;
export const BUBBLE_AUTO_HIDE_MS = 4_500;
export const USER_REACTION_HOLD_MS = 3_200;
export const WAKE_SURPRISED_HOLD_MS = 1_400;
export const FAST_SCROLL_SPEED_THRESHOLD_PX_PER_SEC = 3000;
export const FAST_SCROLL_SUSTAINED_MS = 400;
export const LINGER_VISIBILITY_RATIO = 0.5;
export const LINGER_DURATION_MS = 10_000;
export const CURSOR_STILL_DELAY_MS = 2500;
export const TAB_AWAY_DELAY_MS = 3000;

export type EventSourceKind = 'user' | 'idle';

export interface BiyooBrainContext {
  state: BiyooBrainState;
  source: EventSourceKind;
  activeSection: BiyooSectionId | null;
  bubble: string | null;
  bubbleId: number;
  lastBubbleAt: number;
  userHoldUntil: number;
  wakeLockUntil: number;
  pointingArm: 'left' | 'right' | null;
  hopNonce: number;
  qaActive: boolean;
  quietMode: boolean;
  idleStagesFired: {
    curious: boolean;
    sleepy: boolean;
    sleeping: boolean;
  };
  lastVariantByKey: Partial<Record<BiyooLineKey, number>>;
}

export type BiyooBrainEvent =
  | { type: 'SECTION_ENTER'; section: BiyooSectionId; now: number; initialMount?: boolean }
  | { type: 'SECTION_LEAVE'; section: BiyooSectionId; now: number }
  | { type: 'CLICK'; now: number; arm?: 'left' | 'right' | null }
  | { type: 'SCROLL_TO_BOTTOM'; now: number }
  | { type: 'RETURN_TO_TOP'; now: number }
  | { type: 'WAKE_INPUT'; now: number }
  | { type: 'USER_ACTIVITY'; now: number }
  | { type: 'IDLE_TICK'; inactiveMs: number; now: number; idleScale?: number }
  | { type: 'HOLD_EXPIRED'; now: number }
  | { type: 'SPEECH_DISMISSED' }
  | { type: 'QA_OPEN'; now: number }
  | { type: 'QA_CLOSE'; now: number }
  | { type: 'QA_STATE'; state: BiyooBrainState; now: number }
  | { type: 'SET_QUIET_MODE'; quiet: boolean; now: number }
  | { type: 'EXTERNAL_ACTION'; state: BiyooBrainState; line?: string | null; now: number; arm?: 'left' | 'right' | null }
  | { type: 'FORCE_STATE'; state: BiyooBrainState; line?: string | null; arm?: 'left' | 'right' | null; now: number; bypassCooldown?: boolean }
  | { type: 'LATE_NIGHT'; now: number; idleScale?: number }
  | { type: 'RETURN_VISITOR'; visitCount: number; now: number; idleScale?: number }
  | { type: 'FAST_SCROLL'; now: number; idleScale?: number }
  | { type: 'LINGER'; now: number; idleScale?: number }
  | { type: 'CURSOR_STILL'; arm: 'left' | 'right'; now: number; idleScale?: number }
  | { type: 'CLEAR_POINTING_ARM' }
  | { type: 'TAB_AWAY'; now: number }
  | { type: 'TAB_RETURN'; now: number; idleScale?: number };

export interface BiyooBrainEffect {
  dismissOldBubbleFirst: boolean;
  bubbleChanged: boolean;
  bubbleSuppressedByCooldown: boolean;
  triggeredHop: boolean;
  actionLog: string;
}

export function createInitialBrainContext(quietMode = false): BiyooBrainContext {
  return {
    state: 'idle',
    source: 'user',
    activeSection: 'hero',
    bubble: null,
    bubbleId: 0,
    lastBubbleAt: 0,
    userHoldUntil: 0,
    wakeLockUntil: 0,
    pointingArm: null,
    hopNonce: 0,
    qaActive: false,
    quietMode,
    idleStagesFired: {
      curious: false,
      sleepy: false,
      sleeping: false,
    },
    lastVariantByKey: {},
  };
}

function trySetSpeech(
  ctx: BiyooBrainContext,
  now: number,
  keyOrText: { key: BiyooLineKey } | { text: string },
  options: { bypassCooldown?: boolean; idleScale?: number } = {}
): {
  bubble: string | null;
  bubbleId: number;
  lastBubbleAt: number;
  lastVariantByKey: Partial<Record<BiyooLineKey, number>>;
  dismissOld: boolean;
  changed: boolean;
  suppressed: boolean;
} {
  if (ctx.quietMode) {
    return {
      bubble: ctx.bubble,
      bubbleId: ctx.bubbleId,
      lastBubbleAt: ctx.lastBubbleAt,
      lastVariantByKey: ctx.lastVariantByKey,
      dismissOld: false,
      changed: false,
      suppressed: true,
    };
  }

  const scale = options.idleScale ?? 1.0;
  const cooldownMs = BUBBLE_COOLDOWN_MS * (scale < 1 ? scale : 1);
  const elapsed = ctx.lastBubbleAt > 0 ? now - ctx.lastBubbleAt : Infinity;

  if (!options.bypassCooldown && elapsed < cooldownMs) {
    return {
      bubble: ctx.bubble,
      bubbleId: ctx.bubbleId,
      lastBubbleAt: ctx.lastBubbleAt,
      lastVariantByKey: ctx.lastVariantByKey,
      dismissOld: false,
      changed: false,
      suppressed: true,
    };
  }

  let nextText: string;
  let nextVariants = ctx.lastVariantByKey;
  if ('key' in keyOrText) {
    const picked = pickBiyooLine(keyOrText.key, ctx.lastVariantByKey);
    nextText = picked.line;
    nextVariants = { ...ctx.lastVariantByKey, [keyOrText.key]: picked.nextIndex };
  } else {
    nextText = keyOrText.text;
  }

  const dismissOld = ctx.bubble !== null;
  return {
    bubble: nextText,
    bubbleId: ctx.bubbleId + 1,
    lastBubbleAt: now,
    lastVariantByKey: nextVariants,
    dismissOld,
    changed: true,
    suppressed: false,
  };
}

function getRestingState(ctx: BiyooBrainContext): BiyooBrainState {
  if (ctx.activeSection) {
    return SECTION_TO_BRAIN_STATE[ctx.activeSection] ?? 'idle';
  }
  return 'idle';
}

export function reduceBiyooBrain(
  ctx: BiyooBrainContext,
  event: BiyooBrainEvent
): { context: BiyooBrainContext; effect: BiyooBrainEffect | null } {
  switch (event.type) {
    case 'SPEECH_DISMISSED': {
      if (ctx.bubble === null) return { context: ctx, effect: null };
      return {
        context: { ...ctx, bubble: null },
        effect: {
          dismissOldBubbleFirst: true,
          bubbleChanged: true,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: 'Speech bubble dismissed',
        },
      };
    }

    case 'SET_QUIET_MODE': {
      const nextQuiet = event.quiet;
      return {
        context: {
          ...ctx,
          quietMode: nextQuiet,
          state: nextQuiet ? 'idle' : ctx.state,
          bubble: nextQuiet ? null : ctx.bubble,
          pointingArm: nextQuiet ? null : ctx.pointingArm,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: nextQuiet && ctx.bubble !== null,
          bubbleChanged: nextQuiet && ctx.bubble !== null,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Quiet mode ${nextQuiet ? 'ON' : 'OFF'}`,
        },
      };
    }

    case 'QA_OPEN': {
      return {
        context: {
          ...ctx,
          qaActive: true,
          source: 'user',
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: false,
          bubbleChanged: false,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Q&A opened (state: ${ctx.state})`,
        },
      };
    }

    case 'QA_CLOSE': {
      const resting = getRestingState(ctx);
      return {
        context: {
          ...ctx,
          qaActive: false,
          source: 'user',
          state: resting,
          userHoldUntil: event.now + 1000,
        },
        effect: {
          dismissOldBubbleFirst: false,
          bubbleChanged: false,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Q&A closed -> ${resting}`,
        },
      };
    }

    case 'QA_STATE': {
      return {
        context: {
          ...ctx,
          source: 'user',
          state: event.state,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
        },
        effect: {
          dismissOldBubbleFirst: false,
          bubbleChanged: false,
          bubbleSuppressedByCooldown: false,
          triggeredHop: event.state === 'happy',
          actionLog: `Q&A state -> ${event.state}`,
        },
      };
    }

    // Wake from sleepy (idle-ladder) / sleeping on any input
    case 'WAKE_INPUT': {
      const isAsleepOrIdleSleepy =
        ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy);
      if (!isAsleepOrIdleSleepy || event.now < ctx.wakeLockUntil) {
        return { context: ctx, effect: null };
      }

      const speech = ctx.qaActive
        ? null
        : trySetSpeech(ctx, event.now, { key: 'wake' });

      return {
        context: {
          ...ctx,
          state: 'surprised',
          source: 'user',
          bubble: speech ? speech.bubble : ctx.bubble,
          bubbleId: speech ? speech.bubbleId : ctx.bubbleId,
          lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
          lastVariantByKey: speech ? speech.lastVariantByKey : ctx.lastVariantByKey,
          userHoldUntil: event.now + WAKE_SURPRISED_HOLD_MS,
          wakeLockUntil: event.now + WAKE_SURPRISED_HOLD_MS,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech?.dismissOld ?? false,
          bubbleChanged: speech?.changed ?? false,
          bubbleSuppressedByCooldown: speech?.suppressed ?? false,
          triggeredHop: true,
          actionLog: `Woke from ${ctx.state} -> surprised`,
        },
      };
    }

    // User activity while awake: overrides idle-ladder curious back to resting state
    case 'USER_ACTIVITY': {
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }
      if (event.now < ctx.wakeLockUntil) {
        return { context: ctx, effect: null };
      }

      const resetStages = { curious: false, sleepy: false, sleeping: false };
      if (ctx.source === 'idle' && ctx.state === 'curious') {
        const resting = getRestingState(ctx);
        return {
          context: {
            ...ctx,
            state: resting,
            source: 'user',
            bubble: null,
            pointingArm: null,
            idleStagesFired: resetStages,
          },
          effect: {
            dismissOldBubbleFirst: ctx.bubble !== null,
            bubbleChanged: ctx.bubble !== null,
            bubbleSuppressedByCooldown: false,
            triggeredHop: false,
            actionLog: `User activity overrode idle curious -> ${resting}`,
          },
        };
      }

      if (
        !ctx.idleStagesFired.curious &&
        !ctx.idleStagesFired.sleepy &&
        !ctx.idleStagesFired.sleeping
      ) {
        return { context: ctx, effect: null };
      }

      return {
        context: { ...ctx, idleStagesFired: resetStages },
        effect: null,
      };
    }

    // User clicks Biyoo
    case 'CLICK': {
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }

      const speech = trySetSpeech(ctx, event.now, { key: 'click' });
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: event.arm ?? null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: 'Click -> happy',
        },
      };
    }

    // Scroll to bottom
    case 'SCROLL_TO_BOTTOM': {
      if (ctx.qaActive || ctx.quietMode) return { context: ctx, effect: null };
      const speech = trySetSpeech(ctx, event.now, { key: 'scrollBottom' });
      return {
        context: {
          ...ctx,
          state: 'surprised',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + 1800,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: 'Scroll to bottom -> surprised',
        },
      };
    }

    // Return to top
    case 'RETURN_TO_TOP': {
      if (ctx.qaActive || ctx.quietMode) return { context: ctx, effect: null };
      const speech = trySetSpeech(ctx, event.now, { key: 'returnTop' });
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'user',
          activeSection: 'hero',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + 1800,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: 'Return to top -> happy',
        },
      };
    }

    // IntersectionObserver section enter
    case 'SECTION_ENTER': {
      const nextSection = event.section;
      const targetState = SECTION_TO_BRAIN_STATE[nextSection] ?? 'idle';

      // On initial mount at hero, stay calmly in idle without overriding with bubble
      if (event.initialMount && nextSection === 'hero') {
        return {
          context: { ...ctx, activeSection: 'hero' },
          effect: null,
        };
      }

      if (ctx.quietMode || ctx.qaActive) {
        return {
          context: { ...ctx, activeSection: nextSection },
          effect: null,
        };
      }

      // Do not interrupt wake-up / scroll-to-bottom / return-to-top lock window
      if (event.now < ctx.wakeLockUntil) {
        return {
          context: { ...ctx, activeSection: nextSection },
          effect: null,
        };
      }

      const speech = trySetSpeech(ctx, event.now, { key: nextSection });
      const shouldHop = targetState === 'happy' && ctx.activeSection !== nextSection;

      return {
        context: {
          ...ctx,
          activeSection: nextSection,
          state: targetState,
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          hopNonce: shouldHop ? ctx.hopNonce + 1 : ctx.hopNonce,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: shouldHop,
          actionLog: `Section #${nextSection} entered -> ${targetState}`,
        },
      };
    }

    case 'SECTION_LEAVE': {
      if (ctx.activeSection !== event.section) {
        return { context: ctx, effect: null };
      }
      return {
        context: { ...ctx, activeSection: null },
        effect: null,
      };
    }

    case 'HOLD_EXPIRED': {
      if (ctx.qaActive || ctx.source === 'idle') return { context: ctx, effect: null };
      if (event.now < ctx.userHoldUntil) return { context: ctx, effect: null };

      const resting = getRestingState(ctx);
      if (ctx.state === resting && ctx.pointingArm === null) {
        return { context: ctx, effect: null };
      }

      return {
        context: {
          ...ctx,
          state: resting,
          pointingArm: null,
        },
        effect: {
          dismissOldBubbleFirst: false,
          bubbleChanged: false,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Hold expired -> ${resting}`,
        },
      };
    }

    // Idle ladder: 20s -> curious, 45s -> sleepy, 90s -> sleeping
    // Never overrides active user holds or Q&A or quietMode
    case 'IDLE_TICK': {
      if (ctx.quietMode || ctx.qaActive) return { context: ctx, effect: null };
      if (event.now < ctx.userHoldUntil || event.now < ctx.wakeLockUntil) {
        return { context: ctx, effect: null };
      }

      const scale = event.idleScale ?? 1.0;
      const t20 = IDLE_LADDER_CURIOUS_MS * scale;
      const t45 = IDLE_LADDER_SLEEPY_MS * scale;
      const t90 = IDLE_LADDER_SLEEPING_MS * scale;

      if (event.inactiveMs >= t90 && !ctx.idleStagesFired.sleeping) {
        const hadBubble = ctx.bubble !== null;
        return {
          context: {
            ...ctx,
            state: 'sleeping',
            source: 'idle',
            bubble: null,
            bubbleId: hadBubble ? ctx.bubbleId + 1 : ctx.bubbleId,
            pointingArm: null,
            idleStagesFired: { curious: true, sleepy: true, sleeping: true },
          },
          effect: {
            dismissOldBubbleFirst: hadBubble,
            bubbleChanged: hadBubble,
            bubbleSuppressedByCooldown: false,
            triggeredHop: false,
            actionLog: `Inactivity ${(event.inactiveMs / 1000).toFixed(1)}s -> sleeping`,
          },
        };
      }

      if (event.inactiveMs >= t45 && event.inactiveMs < t90 && !ctx.idleStagesFired.sleepy) {
        const speech = trySetSpeech(ctx, event.now, { key: 'idleSleepy' }, { idleScale: scale });
        return {
          context: {
            ...ctx,
            state: 'sleepy',
            source: 'idle',
            bubble: speech.bubble,
            bubbleId: speech.bubbleId,
            lastBubbleAt: speech.lastBubbleAt,
            lastVariantByKey: speech.lastVariantByKey,
            pointingArm: null,
            idleStagesFired: { curious: true, sleepy: true, sleeping: false },
          },
          effect: {
            dismissOldBubbleFirst: speech.dismissOld,
            bubbleChanged: speech.changed,
            bubbleSuppressedByCooldown: speech.suppressed,
            triggeredHop: false,
            actionLog: `Inactivity ${(event.inactiveMs / 1000).toFixed(1)}s -> sleepy`,
          },
        };
      }

      if (event.inactiveMs >= t20 && event.inactiveMs < t45 && !ctx.idleStagesFired.curious) {
        const speech = trySetSpeech(ctx, event.now, { key: 'idleCurious' }, { idleScale: scale });
        return {
          context: {
            ...ctx,
            state: 'curious',
            source: 'idle',
            bubble: speech.bubble,
            bubbleId: speech.bubbleId,
            lastBubbleAt: speech.lastBubbleAt,
            lastVariantByKey: speech.lastVariantByKey,
            pointingArm: null,
            idleStagesFired: { curious: true, sleepy: false, sleeping: false },
          },
          effect: {
            dismissOldBubbleFirst: speech.dismissOld,
            bubbleChanged: speech.changed,
            bubbleSuppressedByCooldown: speech.suppressed,
            triggeredHop: false,
            actionLog: `Inactivity ${(event.inactiveMs / 1000).toFixed(1)}s -> curious`,
          },
        };
      }

      return { context: ctx, effect: null };
    }

    case 'EXTERNAL_ACTION': {
      if (ctx.quietMode || ctx.qaActive || event.now < ctx.wakeLockUntil) {
        return { context: ctx, effect: null };
      }
      const lineKey: BiyooLineKey = ctx.activeSection ?? 'click';
      const speech = trySetSpeech(ctx, event.now, { key: lineKey });
      return {
        context: {
          ...ctx,
          state: event.state,
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          pointingArm: event.arm ?? null,
          hopNonce: event.state === 'happy' || event.state === 'surprised' ? ctx.hopNonce + 1 : ctx.hopNonce,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: event.state === 'happy' || event.state === 'surprised',
          actionLog: `External action -> ${event.state}`,
        },
      };
    }

    case 'FORCE_STATE': {
      const hasLine = typeof event.line === 'string' && event.line.length > 0;
      const speech = hasLine
        ? trySetSpeech(ctx, event.now, { text: event.line as string }, { bypassCooldown: event.bypassCooldown })
        : null;
      const shouldClearBubble = event.line === null || event.line === undefined;
      return {
        context: {
          ...ctx,
          state: event.state,
          source: event.state === 'sleepy' || event.state === 'sleeping' ? 'idle' : 'user',
          bubble: shouldClearBubble ? null : speech ? speech.bubble : ctx.bubble,
          bubbleId: shouldClearBubble ? ctx.bubbleId + 1 : speech ? speech.bubbleId : ctx.bubbleId,
          lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
          pointingArm: event.arm ?? null,
          hopNonce: event.state === 'surprised' ? ctx.hopNonce + 1 : ctx.hopNonce,
          userHoldUntil:
            event.state === 'idle' || event.state === 'sleepy' || event.state === 'sleeping'
              ? 0
              : event.now + 60_000,
          wakeLockUntil: 0,
          idleStagesFired: {
            curious: event.state === 'curious' || event.state === 'sleepy' || event.state === 'sleeping',
            sleepy: event.state === 'sleepy' || event.state === 'sleeping',
            sleeping: event.state === 'sleeping',
          },
        },
        effect: {
          dismissOldBubbleFirst: shouldClearBubble ? ctx.bubble !== null : speech?.dismissOld ?? false,
          bubbleChanged: shouldClearBubble ? ctx.bubble !== null : speech?.changed ?? false,
          bubbleSuppressedByCooldown: speech?.suppressed ?? false,
          triggeredHop: event.state === 'surprised',
          actionLog: `Forced state -> ${event.state}`,
        },
      };
    }

    case 'LATE_NIGHT': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        event.now < ctx.userHoldUntil ||
        event.now < ctx.wakeLockUntil
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'lateNight' }, { idleScale: event.idleScale });
      return {
        context: {
          ...ctx,
          state: 'sleepy',
          source: 'idle',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          pointingArm: null,
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: false,
          actionLog: 'Late night (00:00-04:59) -> sleepy',
        },
      };
    }

    case 'RETURN_VISITOR': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        event.visitCount < 2 ||
        event.now < ctx.userHoldUntil ||
        event.now < ctx.wakeLockUntil
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(
        ctx,
        event.now,
        { key: 'returnVisitor' },
        { idleScale: event.idleScale }
      );
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'idle',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          pointingArm: null,
          hopNonce: ctx.hopNonce + 1,
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: `Return visitor (#${event.visitCount}) -> happy`,
        },
      };
    }

    case 'FAST_SCROLL': {
      if (ctx.quietMode || ctx.qaActive || event.now < ctx.wakeLockUntil) {
        return { context: ctx, effect: null };
      }
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'fastScroll' }, { idleScale: event.idleScale });
      return {
        context: {
          ...ctx,
          state: 'thinking',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + 2000,
          wakeLockUntil: event.now + 2000,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: false,
          actionLog: 'Fast scroll -> thinking',
        },
      };
    }

    case 'LINGER': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        event.now < ctx.wakeLockUntil ||
        ctx.state === 'sleeping' ||
        (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'linger' }, { idleScale: event.idleScale });
      return {
        context: {
          ...ctx,
          state: 'curious',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: false,
          actionLog: 'Linger -> curious',
        },
      };
    }

    case 'CURSOR_STILL': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        event.now < ctx.wakeLockUntil ||
        ctx.state === 'sleeping' ||
        (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'cursorStill' }, { idleScale: event.idleScale });
      return {
        context: {
          ...ctx,
          state: 'curious',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          pointingArm: event.arm,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: false,
          actionLog: `Cursor still (${event.arm} arm) -> curious`,
        },
      };
    }

    case 'CLEAR_POINTING_ARM': {
      if (ctx.pointingArm === null) return { context: ctx, effect: null };
      return {
        context: { ...ctx, pointingArm: null },
        effect: null,
      };
    }

    case 'TAB_AWAY': {
      if (ctx.quietMode) return { context: ctx, effect: null };
      const hadBubble = ctx.bubble !== null;
      return {
        context: {
          ...ctx,
          state: 'curious',
          source: 'idle',
          bubble: null,
          bubbleId: hadBubble ? ctx.bubbleId + 1 : ctx.bubbleId,
          pointingArm: null,
        },
        effect: {
          dismissOldBubbleFirst: hadBubble,
          bubbleChanged: hadBubble,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: 'Tab hidden > 3s -> curious ("Biyoo misses you")',
        },
      };
    }

    case 'TAB_RETURN': {
      if (ctx.quietMode || ctx.qaActive) return { context: ctx, effect: null };
      const speech = trySetSpeech(ctx, event.now, { key: 'tabReturn' }, { idleScale: event.idleScale });
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + 1200,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: 'Tab return -> happy',
        },
      };
    }

    default:
      return { context: ctx, effect: null };
  }
}
