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
  | 'sleeping'
  | 'carried'
  | 'dizzy'
  | 'annoyed'
  | 'deadpan'
  | 'suspicious'
  | 'smug'
  | 'embarrassed'
  | 'worried'
  | 'proud'
  | 'excited';

export type BiyooCarryMood = 'confused' | 'annoyed' | 'deadpan' | 'suspicious';

export type BiyooVisitorRole = 'recruiter' | 'engineer' | 'just-looking';

export type BiyooProjectId = 'edge-cloud' | 'ratify' | 'iac-verifier';

export type BiyooBubbleMode =
  | 'normal'
  | 'intent-prompt'
  | 'recruiter-offer'
  | 'tour-step'
  | 'engineer-links';

export type BiyooDropProjectId =
  | 'edge-cloud'
  | 'ratify'
  | 'iac-verifier'
  | 'backtrace'
  | 'reelclaim';

export type BiyooDropTarget = 'edge' | 'hero-name' | BiyooDropProjectId | null;

export const BIYOO_BRAIN_STATES: readonly BiyooBrainState[] = [
  'idle',
  'curious',
  'happy',
  'surprised',
  'thinking',
  'sleepy',
  'sleeping',
  'carried',
  'dizzy',
  'annoyed',
  'deadpan',
  'suspicious',
  'smug',
  'embarrassed',
  'worried',
  'proud',
  'excited',
] as const;

export const BRAIN_STATE_TO_EXPRESSION: Record<BiyooBrainState, BiyooExpressionName> = {
  idle: 'neutral',
  curious: 'curious',
  happy: 'happy',
  surprised: 'surprised',
  thinking: 'confused',
  sleepy: 'sleepy',
  sleeping: 'sleeping',
  carried: 'confused',
  dizzy: 'dizzy',
  annoyed: 'annoyed',
  deadpan: 'deadpan',
  suspicious: 'suspicious',
  smug: 'smug',
  embarrassed: 'embarrassed',
  worried: 'worried',
  proud: 'proud',
  excited: 'excited',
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
export const MOBILE_BUBBLE_AUTO_HIDE_MS = 3_000;
export const DOUBLE_TAP_REMINDER_DELAY_MS = 45_000;
export const MAX_DOUBLE_TAP_REMINDERS_PER_VISIT = 2;
export const USER_REACTION_HOLD_MS = 3_200;
export const WAKE_SURPRISED_HOLD_MS = 1_400;
export const FAST_SCROLL_SPEED_THRESHOLD_PX_PER_SEC = 3000;
export const FAST_SCROLL_SUSTAINED_MS = 400;
export const LINGER_VISIBILITY_RATIO = 0.5;
export const LINGER_DURATION_MS = 10_000;
export const CURSOR_STILL_DELAY_MS = 2500;
export const TAB_AWAY_DELAY_MS = 3000;
export const HERO_INTENT_DELAY_MS = 6_000;
export const MAX_MEMORY_CALLOUTS_PER_VISIT = 2;
export const MAX_UNPROMPTED_BUBBLES_PER_VISIT = 3;
export const PATIENCE_WINDOW_MS = 3 * 60 * 1000;
export const REGRAB_SUSPICIOUS_MS = 3_000;
export const DIZZY_DURATION_MS = 1_000;

export interface BiyooTourStepDef {
  sectionId: BiyooSectionId;
  domId: string;
  lineKey: BiyooLineKey;
  state: BiyooBrainState;
}

export const BIYOO_TOUR_STEPS: readonly BiyooTourStepDef[] = [
  { sectionId: 'edge-cloud', domId: 'edge-cloud', lineKey: 'tourStep_edge-cloud', state: 'excited' },
  { sectionId: 'ratify', domId: 'ratify', lineKey: 'tourStep_ratify', state: 'thinking' },
  { sectionId: 'iac-verifier', domId: 'iac-verifier', lineKey: 'tourStep_iac-verifier', state: 'smug' },
  { sectionId: 'contact', domId: 'contact', lineKey: 'tourStep_contact', state: 'proud' },
] as const;

export type EventSourceKind = 'user' | 'idle';

export interface BiyooBrainContext {
  state: BiyooBrainState;
  source: EventSourceKind;
  activeSection: BiyooSectionId | null;
  bubble: string | null;
  bubbleId: number;
  lastBubbleAt: number;
  lastBubbleKey: BiyooLineKey | null;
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
  grabTimestamps: number[];
  lastDropAt: number;
  carryMood: BiyooCarryMood | null;
  dizzyUntil: number;
  postDizzyState: 'annoyed' | 'deadpan' | null;
  preDragState: BiyooBrainState | null;
  expressionOverride: BiyooExpressionName | null;
  visitCount: number;
  visitorRole: BiyooVisitorRole | null;
  intentPrompted: boolean;
  intentDismissed: boolean;
  hasLeftHero: boolean;
  bubbleMode: BiyooBubbleMode;
  tourActive: boolean;
  tourStepIndex: number;
  viewedProjects: BiyooProjectId[];
  memoryCalloutsCount: number;
  usedMemoryKeys: string[];
  unpromptedBubblesCount: number;
  hasInteractedWithBiyoo: boolean;
  doubleTapOpened: boolean;
  doubleTapReminderCount: number;
  lastDoubleTapReminderAt: number;
}

export type BiyooBrainEvent =
  | { type: 'SECTION_ENTER'; section: BiyooSectionId; now: number; initialMount?: boolean }
  | { type: 'SECTION_LEAVE'; section: BiyooSectionId; now: number }
  | { type: 'CLICK'; now: number; arm?: 'left' | 'right' | null; suppressBubble?: boolean }
  | { type: 'SCROLL_TO_BOTTOM'; now: number }
  | { type: 'RETURN_TO_TOP'; now: number }
  | { type: 'WAKE_INPUT'; now: number }
  | { type: 'USER_ACTIVITY'; now: number }
  | { type: 'IDLE_TICK'; inactiveMs: number; now: number; idleScale?: number; suppressSleepyBubble?: boolean }
  | { type: 'HOLD_EXPIRED'; now: number }
  | { type: 'SPEECH_DISMISSED'; userInitiated?: boolean }
  | { type: 'QA_OPEN'; now: number }
  | { type: 'QA_CLOSE'; now: number }
  | { type: 'QA_STATE'; state: BiyooBrainState; now: number }
  | { type: 'SET_QUIET_MODE'; quiet: boolean; now: number }
  | { type: 'EXTERNAL_ACTION'; state: BiyooBrainState; line?: string | null; now: number; arm?: 'left' | 'right' | null }
  | { type: 'FORCE_STATE'; state: BiyooBrainState; expression?: BiyooExpressionName | null; line?: string | null; arm?: 'left' | 'right' | null; now: number; bypassCooldown?: boolean }
  | { type: 'LATE_NIGHT'; now: number; idleScale?: number }
  | { type: 'RETURN_VISITOR'; visitCount: number; now: number; idleScale?: number }
  | { type: 'FAST_SCROLL'; now: number; idleScale?: number }
  | { type: 'LINGER'; now: number; idleScale?: number }
  | { type: 'CURSOR_STILL'; arm: 'left' | 'right'; now: number; idleScale?: number }
  | { type: 'CLEAR_POINTING_ARM' }
  | { type: 'TAB_AWAY'; now: number }
  | { type: 'TAB_RETURN'; now: number; idleScale?: number }
  | { type: 'GRAB_START'; now: number; suppressDragChatter?: boolean }
  | { type: 'DRAG_DROP'; now: number; dropTarget?: BiyooDropTarget; suppressDragChatter?: boolean }
  | { type: 'DRAG_CANCEL'; now: number }
  | { type: 'DIZZY_SETTLE'; now: number; suppressDragChatter?: boolean }
  | { type: 'POSITION_MOVE'; now: number }
  | {
      type: 'SESSION_INFO';
      visitCount: number;
      visitorRole?: BiyooVisitorRole | null;
      intentDismissed?: boolean;
      viewedProjects?: BiyooProjectId[];
      doubleTapOpened?: boolean;
    }
  | { type: 'DOUBLE_TAP_OPENED' }
  | { type: 'DOUBLE_TAP_REMINDER'; now: number }
  | { type: 'HERO_INTENT_PROMPT'; now: number; idleScale?: number }
  | { type: 'SET_VISITOR_ROLE'; role: BiyooVisitorRole; now: number; fromPanel?: boolean }
  | { type: 'DISMISS_INTENT_PROMPT'; now: number }
  | { type: 'TOUR_START'; now: number }
  | { type: 'TOUR_NEXT'; now: number }
  | { type: 'TOUR_EXIT'; now: number; reason?: 'skip' | 'exit' }
  | { type: 'PROOF_LINK_OPENED'; now: number; idleScale?: number }
  | { type: 'SHOW_ME_SECTION'; sectionId: BiyooSectionId; arm?: 'left' | 'right'; now: number }
  | { type: 'EASTER_EGG'; egg: '7-clicks' | 'konami'; now: number; idleScale?: number };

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
    lastBubbleKey: null,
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
    grabTimestamps: [],
    lastDropAt: 0,
    carryMood: null,
    dizzyUntil: 0,
    postDizzyState: null,
    preDragState: null,
    expressionOverride: null,
    visitCount: 1,
    visitorRole: null,
    intentPrompted: false,
    intentDismissed: false,
    hasLeftHero: false,
    bubbleMode: 'normal',
    tourActive: false,
    tourStepIndex: 0,
    viewedProjects: [],
    memoryCalloutsCount: 0,
    usedMemoryKeys: [],
    unpromptedBubblesCount: 0,
    hasInteractedWithBiyoo: false,
    doubleTapOpened: false,
    doubleTapReminderCount: 0,
    lastDoubleTapReminderAt: 0,
  };
}

export function getBrainExpression(ctx: BiyooBrainContext): BiyooExpressionName {
  if (ctx.expressionOverride) {
    return ctx.expressionOverride;
  }
  if (ctx.state === 'carried') {
    if (ctx.carryMood === 'annoyed') return 'annoyed';
    if (ctx.carryMood === 'deadpan') return 'deadpan';
    if (ctx.carryMood === 'suspicious') return 'suspicious';
    return 'confused';
  }
  return BRAIN_STATE_TO_EXPRESSION[ctx.state];
}

function pruneGrabTimestamps(timestamps: number[], now: number): number[] {
  if (timestamps.length === 0) return timestamps;
  const lastGrab = timestamps[timestamps.length - 1];
  if (now - lastGrab >= PATIENCE_WINDOW_MS) {
    return [];
  }
  return timestamps.filter((ts) => now - ts < PATIENCE_WINDOW_MS);
}

function trySetSpeech(
  ctx: BiyooBrainContext,
  now: number,
  keyOrText: { key: BiyooLineKey } | { text: string },
  options: {
    bypassCooldown?: boolean;
    idleScale?: number;
    overrideIdlePrompt?: boolean;
    overrideClickBubble?: boolean;
    unprompted?: boolean;
  } = {}
): {
  bubble: string | null;
  bubbleId: number;
  lastBubbleAt: number;
  lastBubbleKey: BiyooLineKey | null;
  lastVariantByKey: Partial<Record<BiyooLineKey, number>>;
  unpromptedBubblesCount: number;
  dismissOld: boolean;
  changed: boolean;
  suppressed: boolean;
} {
  if (ctx.quietMode) {
    return {
      bubble: ctx.bubble,
      bubbleId: ctx.bubbleId,
      lastBubbleAt: ctx.lastBubbleAt,
      lastBubbleKey: ctx.lastBubbleKey,
      lastVariantByKey: ctx.lastVariantByKey,
      unpromptedBubblesCount: ctx.unpromptedBubblesCount,
      dismissOld: false,
      changed: false,
      suppressed: true,
    };
  }

  if (
    options.unprompted &&
    !ctx.hasInteractedWithBiyoo &&
    ctx.unpromptedBubblesCount >= MAX_UNPROMPTED_BUBBLES_PER_VISIT
  ) {
    return {
      bubble: ctx.bubble,
      bubbleId: ctx.bubbleId,
      lastBubbleAt: ctx.lastBubbleAt,
      lastBubbleKey: ctx.lastBubbleKey,
      lastVariantByKey: ctx.lastVariantByKey,
      unpromptedBubblesCount: ctx.unpromptedBubblesCount,
      dismissOld: false,
      changed: false,
      suppressed: true,
    };
  }

  const canOverrideIdlePrompt =
    Boolean(options.overrideIdlePrompt) &&
    ctx.source === 'idle' &&
    ctx.bubbleMode === 'intent-prompt';
  const canOverrideClickBubble =
    Boolean(options.overrideClickBubble) && ctx.lastBubbleKey === 'click';
  const scale = options.idleScale ?? 1.0;
  const cooldownMs = BUBBLE_COOLDOWN_MS * (scale < 1 ? scale : 1);
  const elapsed = ctx.lastBubbleAt > 0 ? now - ctx.lastBubbleAt : Infinity;

  if (
    !options.bypassCooldown &&
    !canOverrideIdlePrompt &&
    !canOverrideClickBubble &&
    elapsed < cooldownMs
  ) {
    return {
      bubble: ctx.bubble,
      bubbleId: ctx.bubbleId,
      lastBubbleAt: ctx.lastBubbleAt,
      lastBubbleKey: ctx.lastBubbleKey,
      lastVariantByKey: ctx.lastVariantByKey,
      unpromptedBubblesCount: ctx.unpromptedBubblesCount,
      dismissOld: false,
      changed: false,
      suppressed: true,
    };
  }

  let nextText: string;
  let nextVariants = ctx.lastVariantByKey;
  let nextKey: BiyooLineKey | null = null;
  if ('key' in keyOrText) {
    const picked = pickBiyooLine(keyOrText.key, ctx.lastVariantByKey);
    nextText = picked.line;
    nextVariants = { ...ctx.lastVariantByKey, [keyOrText.key]: picked.nextIndex };
    nextKey = keyOrText.key;
  } else {
    nextText = keyOrText.text;
  }

  const dismissOld = ctx.bubble !== null;
  const nextUnpromptedCount =
    options.unprompted && !ctx.hasInteractedWithBiyoo
      ? ctx.unpromptedBubblesCount + 1
      : ctx.unpromptedBubblesCount;
  return {
    bubble: nextText,
    bubbleId: ctx.bubbleId + 1,
    lastBubbleAt: now,
    lastBubbleKey: nextKey,
    lastVariantByKey: nextVariants,
    unpromptedBubblesCount: nextUnpromptedCount,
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

function isProjectSection(section: BiyooSectionId): section is BiyooProjectId {
  return section === 'edge-cloud' || section === 'ratify' || section === 'iac-verifier';
}

function pickMemoryCallout(
  section: BiyooSectionId,
  viewedProjects: BiyooProjectId[],
  usedKeys: string[],
  calloutsCount: number
): { memoryKey: string; lineKey: BiyooLineKey; state: BiyooBrainState } | null {
  if (calloutsCount >= MAX_MEMORY_CALLOUTS_PER_VISIT) return null;

  const trySkipped = (id: BiyooProjectId) => {
    const key = `skipped:${id}`;
    if (!viewedProjects.includes(id) && !usedKeys.includes(key)) {
      return {
        memoryKey: key,
        lineKey: `memorySkipped_${id}` as BiyooLineKey,
        state: 'curious' as BiyooBrainState,
      };
    }
    return null;
  };

  if (section === 'iac-verifier') {
    return trySkipped('ratify');
  }
  if (section === 'side-quests') {
    return trySkipped('ratify') || trySkipped('iac-verifier') || trySkipped('edge-cloud');
  }
  if (section === 'contact') {
    const skipped =
      trySkipped('ratify') || trySkipped('iac-verifier') || trySkipped('edge-cloud');
    if (skipped) return skipped;
    if (
      viewedProjects.includes('edge-cloud') &&
      viewedProjects.includes('ratify') &&
      viewedProjects.includes('iac-verifier') &&
      !usedKeys.includes('viewed:all')
    ) {
      return {
        memoryKey: 'viewed:all',
        lineKey: 'memoryViewedAll',
        state: 'happy',
      };
    }
  }
  return null;
}

export function reduceBiyooBrain(
  ctx: BiyooBrainContext,
  event: BiyooBrainEvent
): { context: BiyooBrainContext; effect: BiyooBrainEffect | null } {
  switch (event.type) {
    case 'SPEECH_DISMISSED': {
      if (ctx.bubble === null && !ctx.tourActive) return { context: ctx, effect: null };
      const wasIntentPrompt = ctx.bubbleMode === 'intent-prompt';
      const wasTour = ctx.tourActive;
      const resting = getRestingState(ctx);
      return {
        context: {
          ...ctx,
          bubble: null,
          bubbleMode: 'normal',
          hasInteractedWithBiyoo: ctx.hasInteractedWithBiyoo || Boolean(event.userInitiated),
          intentDismissed: wasIntentPrompt ? true : ctx.intentDismissed,
          tourActive: false,
          pointingArm: wasTour ? null : ctx.pointingArm,
          state: wasTour ? resting : ctx.state,
          expressionOverride: wasTour ? null : ctx.expressionOverride,
        },
        effect: {
          dismissOldBubbleFirst: ctx.bubble !== null,
          bubbleChanged: ctx.bubble !== null,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: wasTour
            ? 'Tour dismissed via bubble close'
            : 'Speech bubble dismissed',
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
          bubbleMode: nextQuiet ? 'normal' : ctx.bubbleMode,
          tourActive: nextQuiet ? false : ctx.tourActive,
          pointingArm: nextQuiet ? null : ctx.pointingArm,
          carryMood: nextQuiet ? null : ctx.carryMood,
          dizzyUntil: nextQuiet ? 0 : ctx.dizzyUntil,
          postDizzyState: nextQuiet ? null : ctx.postDizzyState,
          expressionOverride: null,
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
          hasInteractedWithBiyoo: true,
          source: 'user',
          bubbleMode: 'normal',
          tourActive: false,
          pointingArm: null,
          expressionOverride: null,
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
          expressionOverride: null,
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
          expressionOverride: null,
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
          expressionOverride: null,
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
      if (ctx.state === 'carried' || ctx.state === 'dizzy') {
        return { context: ctx, effect: null };
      }
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }
      if (event.now < ctx.wakeLockUntil) {
        return { context: ctx, effect: null };
      }

      const resetStages = { curious: false, sleepy: false, sleeping: false };
      if (ctx.source === 'idle' && ctx.state === 'curious' && ctx.bubbleMode === 'normal') {
        const resting = getRestingState(ctx);
        return {
          context: {
            ...ctx,
            state: resting,
            source: 'user',
            bubble: null,
            pointingArm: null,
            expressionOverride: null,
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
      if (ctx.state === 'carried') return { context: ctx, effect: null };
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }

      const speech = event.suppressBubble
        ? {
            bubble: ctx.bubble,
            bubbleId: ctx.bubbleId,
            lastBubbleAt: ctx.lastBubbleAt,
            lastBubbleKey: ctx.lastBubbleKey,
            lastVariantByKey: ctx.lastVariantByKey,
            dismissOld: false,
            changed: false,
            suppressed: false,
          }
        : trySetSpeech(ctx, event.now, { key: 'click' }, { overrideIdlePrompt: true });
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'user',
          hasInteractedWithBiyoo: true,
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          tourActive: false,
          lastBubbleAt: speech.lastBubbleAt,
          lastBubbleKey: speech.changed ? 'click' : speech.lastBubbleKey,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + USER_REACTION_HOLD_MS,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: event.arm ?? null,
          carryMood: null,
          dizzyUntil: 0,
          postDizzyState: null,
          expressionOverride: null,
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
      const speech = trySetSpeech(ctx, event.now, { key: 'scrollBottom' }, { overrideIdlePrompt: true, unprompted: true });
      return {
        context: {
          ...ctx,
          state: 'surprised',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
      const speech = trySetSpeech(ctx, event.now, { key: 'returnTop' }, { unprompted: true });
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'user',
          activeSection: 'hero',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
      const nextHasLeftHero = ctx.hasLeftHero || nextSection !== 'hero';
      const nextViewedProjects =
        isProjectSection(nextSection) && !ctx.viewedProjects.includes(nextSection)
          ? [...ctx.viewedProjects, nextSection]
          : ctx.viewedProjects;

      // On initial mount at hero, stay calmly in idle without overriding with bubble
      if (event.initialMount && nextSection === 'hero') {
        return {
          context: { ...ctx, activeSection: 'hero' },
          effect: null,
        };
      }

      if (ctx.quietMode || ctx.qaActive || ctx.state === 'carried' || ctx.tourActive) {
        return {
          context: {
            ...ctx,
            activeSection: nextSection,
            hasLeftHero: nextHasLeftHero,
            viewedProjects: nextViewedProjects,
          },
          effect: null,
        };
      }

      // Do not interrupt wake-up / scroll-to-bottom / return-to-top lock window
      if (event.now < ctx.wakeLockUntil) {
        return {
          context: {
            ...ctx,
            activeSection: nextSection,
            hasLeftHero: nextHasLeftHero,
            viewedProjects: nextViewedProjects,
          },
          effect: null,
        };
      }

      const memoryCandidate = pickMemoryCallout(
        nextSection,
        nextViewedProjects,
        ctx.usedMemoryKeys,
        ctx.memoryCalloutsCount
      );
      const speech = trySetSpeech(ctx, event.now, {
        key: memoryCandidate ? memoryCandidate.lineKey : nextSection,
      }, { unprompted: true });
      const firedMemory = Boolean(memoryCandidate && speech.changed && !speech.suppressed);
      const resolvedState = firedMemory && memoryCandidate ? memoryCandidate.state : targetState;
      const shouldHop = resolvedState === 'happy' && ctx.activeSection !== nextSection;

      return {
        context: {
          ...ctx,
          activeSection: nextSection,
          hasLeftHero: nextHasLeftHero,
          viewedProjects: nextViewedProjects,
          state: resolvedState,
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
          memoryCalloutsCount: firedMemory ? ctx.memoryCalloutsCount + 1 : ctx.memoryCalloutsCount,
          usedMemoryKeys:
            firedMemory && memoryCandidate
              ? [...ctx.usedMemoryKeys, memoryCandidate.memoryKey]
              : ctx.usedMemoryKeys,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          hopNonce: shouldHop ? ctx.hopNonce + 1 : ctx.hopNonce,
          pointingArm: null,
          carryMood: null,
          dizzyUntil: 0,
          postDizzyState: null,
          expressionOverride: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: shouldHop,
          actionLog: firedMemory && memoryCandidate
            ? `Visit memory (${memoryCandidate.memoryKey}) at #${nextSection} -> ${resolvedState}`
            : `Section #${nextSection} entered -> ${resolvedState}`,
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
      if (ctx.qaActive || ctx.source === 'idle' || ctx.state === 'carried' || ctx.tourActive) {
        return { context: ctx, effect: null };
      }
      if (ctx.state === 'dizzy' && event.now < ctx.dizzyUntil) {
        return { context: ctx, effect: null };
      }
      if (event.now < ctx.userHoldUntil) return { context: ctx, effect: null };

      const resting = getRestingState(ctx);
      if (ctx.state === resting && ctx.pointingArm === null && ctx.expressionOverride === null) {
        return { context: ctx, effect: null };
      }

      return {
        context: {
          ...ctx,
          state: resting,
          pointingArm: null,
          carryMood: null,
          dizzyUntil: 0,
          postDizzyState: null,
          expressionOverride: null,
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
    // Never overrides active user holds, carried, dizzy, Q&A, or quietMode
    case 'IDLE_TICK': {
      const prunedGrabs = pruneGrabTimestamps(ctx.grabTimestamps, event.now);
      const ctxWithPruned =
        prunedGrabs.length !== ctx.grabTimestamps.length
          ? { ...ctx, grabTimestamps: prunedGrabs }
          : ctx;

      if (
        ctxWithPruned.quietMode ||
        ctxWithPruned.qaActive ||
        ctxWithPruned.tourActive ||
        ctxWithPruned.state === 'carried' ||
        ctxWithPruned.state === 'dizzy'
      ) {
        return { context: ctxWithPruned, effect: null };
      }
      if (event.now < ctxWithPruned.userHoldUntil || event.now < ctxWithPruned.wakeLockUntil) {
        return { context: ctxWithPruned, effect: null };
      }

      const scale = event.idleScale ?? 1.0;
      const t20 = IDLE_LADDER_CURIOUS_MS * scale;
      const t45 = IDLE_LADDER_SLEEPY_MS * scale;
      const t90 = IDLE_LADDER_SLEEPING_MS * scale;

      if (event.inactiveMs >= t90 && !ctxWithPruned.idleStagesFired.sleeping) {
        const hadBubble = ctxWithPruned.bubble !== null;
        return {
          context: {
            ...ctxWithPruned,
            state: 'sleeping',
            source: 'idle',
            bubble: null,
            bubbleMode: 'normal',
            bubbleId: hadBubble ? ctxWithPruned.bubbleId + 1 : ctxWithPruned.bubbleId,
            pointingArm: null,
            expressionOverride: null,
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

      if (event.inactiveMs >= t45 && event.inactiveMs < t90 && !ctxWithPruned.idleStagesFired.sleepy) {
        const speech = event.suppressSleepyBubble
          ? {
              bubble: ctxWithPruned.bubble,
              bubbleId: ctxWithPruned.bubbleId,
              lastBubbleAt: ctxWithPruned.lastBubbleAt,
              lastVariantByKey: ctxWithPruned.lastVariantByKey,
              unpromptedBubblesCount: ctxWithPruned.unpromptedBubblesCount,
              dismissOld: false,
              changed: false,
              suppressed: false,
            }
          : trySetSpeech(ctxWithPruned, event.now, { key: 'idleSleepy' }, { idleScale: scale, unprompted: true });
        return {
          context: {
            ...ctxWithPruned,
            state: 'sleepy',
            source: 'idle',
            bubble: speech.bubble,
            bubbleId: speech.bubbleId,
            bubbleMode: speech.changed ? 'normal' : ctxWithPruned.bubbleMode,
            lastBubbleAt: speech.lastBubbleAt,
            lastVariantByKey: speech.lastVariantByKey,
            unpromptedBubblesCount: speech.unpromptedBubblesCount,
            pointingArm: null,
            expressionOverride: null,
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

      if (event.inactiveMs >= t20 && event.inactiveMs < t45 && !ctxWithPruned.idleStagesFired.curious) {
        const speech = trySetSpeech(ctxWithPruned, event.now, { key: 'idleCurious' }, { idleScale: scale, unprompted: true });
        return {
          context: {
            ...ctxWithPruned,
            state: 'curious',
            source: 'idle',
            bubble: speech.bubble,
            bubbleId: speech.bubbleId,
            bubbleMode: speech.changed ? 'normal' : ctxWithPruned.bubbleMode,
            lastBubbleAt: speech.lastBubbleAt,
            lastVariantByKey: speech.lastVariantByKey,
            unpromptedBubblesCount: speech.unpromptedBubblesCount,
            pointingArm: null,
            expressionOverride: null,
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

      return { context: ctxWithPruned, effect: null };
    }

    case 'EXTERNAL_ACTION': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        ctx.state === 'carried' ||
        event.now < ctx.wakeLockUntil
      ) {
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
          expressionOverride: null,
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
          bubbleMode: shouldClearBubble || speech?.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
          pointingArm: event.arm ?? null,
          carryMood: null,
          dizzyUntil: 0,
          postDizzyState: null,
          expressionOverride: event.expression ?? null,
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
          actionLog: `Forced state -> ${event.state}${event.expression ? ` (${event.expression})` : ''}`,
        },
      };
    }

    case 'LATE_NIGHT': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        ctx.state === 'carried' ||
        ctx.state === 'dizzy' ||
        event.now < ctx.userHoldUntil ||
        event.now < ctx.wakeLockUntil
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'lateNight' }, { idleScale: event.idleScale, unprompted: true });
      return {
        context: {
          ...ctx,
          state: 'sleepy',
          source: 'idle',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
        ctx.state === 'carried' ||
        ctx.state === 'dizzy' ||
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
        { idleScale: event.idleScale, unprompted: true }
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
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        ctx.state === 'carried' ||
        event.now < ctx.wakeLockUntil
      ) {
        return { context: ctx, effect: null };
      }
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }
      const speech = trySetSpeech(
        ctx,
        event.now,
        { key: 'fastScroll' },
        { idleScale: event.idleScale, overrideIdlePrompt: true, unprompted: true }
      );
      return {
        context: {
          ...ctx,
          state: 'thinking',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
        ctx.state === 'carried' ||
        ctx.state === 'dizzy' ||
        event.now < ctx.wakeLockUntil ||
        ctx.state === 'sleeping' ||
        (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'linger' }, { idleScale: event.idleScale, unprompted: true });
      return {
        context: {
          ...ctx,
          state: 'curious',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
        ctx.state === 'carried' ||
        ctx.state === 'dizzy' ||
        event.now < ctx.wakeLockUntil ||
        ctx.state === 'sleeping' ||
        (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(ctx, event.now, { key: 'cursorStill' }, { idleScale: event.idleScale, unprompted: true });
      return {
        context: {
          ...ctx,
          state: 'curious',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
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
      const speech = trySetSpeech(ctx, event.now, { key: 'tabReturn' }, { idleScale: event.idleScale, unprompted: true });
      return {
        context: {
          ...ctx,
          state: 'happy',
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + 1200,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          expressionOverride: null,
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

    // Grabbed for drag: patience meter in rolling 3-minute window
    case 'GRAB_START': {
      const pruned = pruneGrabTimestamps(ctx.grabTimestamps, event.now);
      const nextGrabs = [...pruned, event.now];
      const grabCount = nextGrabs.length;
      const isRegrabWithin3s =
        ctx.lastDropAt > 0 && event.now - ctx.lastDropAt <= REGRAB_SUSPICIOUS_MS;

      let carryMood: BiyooCarryMood;
      let lineKey: BiyooLineKey;
      if (grabCount >= 5) {
        carryMood = 'annoyed';
        lineKey = 'grabFedUp';
      } else if (isRegrabWithin3s) {
        carryMood = 'suspicious';
        lineKey = 'grabSuspicious';
      } else if (grabCount >= 3) {
        carryMood = 'deadpan';
        lineKey = 'grabDeadpan';
      } else if (grabCount === 2) {
        carryMood = 'annoyed';
        lineKey = 'grabAnnoyed';
      } else {
        carryMood = 'confused';
        lineKey = 'grabConfused';
      }

      const clearNormalBubble = Boolean(event.suppressDragChatter && ctx.bubbleMode === 'normal' && ctx.bubble !== null);
      const speech =
        ctx.qaActive || event.suppressDragChatter
          ? null
          : trySetSpeech(ctx, event.now, { key: lineKey }, { overrideIdlePrompt: true });
      const preDragState = ctx.state === 'carried' ? ctx.preDragState : ctx.state;

      return {
        context: {
          ...ctx,
          state: 'carried',
          source: 'user',
          hasInteractedWithBiyoo: true,
          tourActive: false,
          bubble: clearNormalBubble ? null : speech ? speech.bubble : ctx.bubble,
          bubbleId: clearNormalBubble ? ctx.bubbleId + 1 : speech ? speech.bubbleId : ctx.bubbleId,
          bubbleMode: clearNormalBubble || speech?.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
          lastVariantByKey: speech ? speech.lastVariantByKey : ctx.lastVariantByKey,
          userHoldUntil: event.now + 60_000,
          wakeLockUntil: 0,
          pointingArm: null,
          grabTimestamps: nextGrabs,
          carryMood,
          dizzyUntil: 0,
          postDizzyState: null,
          preDragState,
          expressionOverride: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: clearNormalBubble || (speech?.dismissOld ?? false),
          bubbleChanged: clearNormalBubble || (speech?.changed ?? false),
          bubbleSuppressedByCooldown: speech?.suppressed ?? false,
          triggeredHop: false,
          actionLog: `Grab #${grabCount}${isRegrabWithin3s ? ' (regrab <3s)' : ''} -> carried (${carryMood})`,
        },
      };
    }

    // Dropped after drag: edge -> embarrassed; hero-name -> worried; project -> smug; normal -> dizzy ~1s -> settle
    case 'DRAG_DROP': {
      const target = event.dropTarget ?? null;
      const pruned = pruneGrabTimestamps(ctx.grabTimestamps, event.now);
      const grabCount = pruned.length;

      if (target === 'edge') {
        const speech =
          ctx.qaActive || event.suppressDragChatter
            ? null
            : trySetSpeech(ctx, event.now, { key: 'dropEdge' }, { overrideIdlePrompt: true });
        return {
          context: {
            ...ctx,
            state: 'embarrassed',
            source: 'user',
            hasInteractedWithBiyoo: true,
            bubble: speech ? speech.bubble : ctx.bubble,
            bubbleId: speech ? speech.bubbleId : ctx.bubbleId,
            bubbleMode: speech?.changed ? 'normal' : ctx.bubbleMode,
            lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
            lastVariantByKey: speech ? speech.lastVariantByKey : ctx.lastVariantByKey,
            userHoldUntil: event.now + USER_REACTION_HOLD_MS,
            lastDropAt: event.now,
            carryMood: null,
            dizzyUntil: 0,
            postDizzyState: null,
            preDragState: null,
            expressionOverride: null,
          },
          effect: {
            dismissOldBubbleFirst: speech?.dismissOld ?? false,
            bubbleChanged: speech?.changed ?? false,
            bubbleSuppressedByCooldown: speech?.suppressed ?? false,
            triggeredHop: false,
            actionLog: 'Drop on edge -> embarrassed',
          },
        };
      }

      if (target === 'hero-name') {
        const speech =
          ctx.qaActive || event.suppressDragChatter
            ? null
            : trySetSpeech(ctx, event.now, { key: 'dropHeroName' }, { overrideIdlePrompt: true });
        return {
          context: {
            ...ctx,
            state: 'worried',
            source: 'user',
            hasInteractedWithBiyoo: true,
            bubble: speech ? speech.bubble : ctx.bubble,
            bubbleId: speech ? speech.bubbleId : ctx.bubbleId,
            bubbleMode: speech?.changed ? 'normal' : ctx.bubbleMode,
            lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
            lastVariantByKey: speech ? speech.lastVariantByKey : ctx.lastVariantByKey,
            userHoldUntil: event.now + USER_REACTION_HOLD_MS,
            lastDropAt: event.now,
            carryMood: null,
            dizzyUntil: 0,
            postDizzyState: null,
            preDragState: null,
            expressionOverride: null,
          },
          effect: {
            dismissOldBubbleFirst: speech?.dismissOld ?? false,
            bubbleChanged: speech?.changed ?? false,
            bubbleSuppressedByCooldown: speech?.suppressed ?? false,
            triggeredHop: false,
            actionLog: 'Drop on hero name -> worried',
          },
        };
      }

      if (target !== null) {
        const lineKey: BiyooLineKey = `dropProject_${target}`;
        const speech =
          ctx.qaActive || event.suppressDragChatter
            ? null
            : trySetSpeech(ctx, event.now, { key: lineKey }, { overrideIdlePrompt: true });
        return {
          context: {
            ...ctx,
            state: 'smug',
            source: 'user',
            hasInteractedWithBiyoo: true,
            bubble: speech ? speech.bubble : ctx.bubble,
            bubbleId: speech ? speech.bubbleId : ctx.bubbleId,
            bubbleMode: speech?.changed ? 'normal' : ctx.bubbleMode,
            lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
            lastVariantByKey: speech ? speech.lastVariantByKey : ctx.lastVariantByKey,
            userHoldUntil: event.now + USER_REACTION_HOLD_MS,
            lastDropAt: event.now,
            carryMood: null,
            dizzyUntil: 0,
            postDizzyState: null,
            preDragState: null,
            expressionOverride: null,
          },
          effect: {
            dismissOldBubbleFirst: speech?.dismissOld ?? false,
            bubbleChanged: speech?.changed ?? false,
            bubbleSuppressedByCooldown: speech?.suppressed ?? false,
            triggeredHop: false,
            actionLog: `Drop on project (${target}) -> smug`,
          },
        };
      }

      // Normal drop: dizzy for ~1s, then settle with "done fooling around?"
      const postState: 'annoyed' | 'deadpan' = grabCount >= 3 ? 'deadpan' : 'annoyed';
      return {
        context: {
          ...ctx,
          state: 'dizzy',
          source: 'user',
          hasInteractedWithBiyoo: true,
          userHoldUntil: event.now + DIZZY_DURATION_MS + USER_REACTION_HOLD_MS,
          lastDropAt: event.now,
          carryMood: null,
          dizzyUntil: event.now + DIZZY_DURATION_MS,
          postDizzyState: postState,
          preDragState: null,
          expressionOverride: null,
        },
        effect: {
          dismissOldBubbleFirst: false,
          bubbleChanged: false,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Drop -> dizzy (${DIZZY_DURATION_MS}ms -> ${postState})`,
        },
      };
    }

    // After ~1s dizzy, settle to annoyed/deadpan with "done fooling around?" line
    case 'DIZZY_SETTLE': {
      if (ctx.state !== 'dizzy' || event.now < ctx.dizzyUntil) {
        return { context: ctx, effect: null };
      }
      const nextState = ctx.postDizzyState ?? 'annoyed';
      const speech =
        ctx.qaActive || event.suppressDragChatter
          ? null
          : trySetSpeech(ctx, event.now, { key: 'dropSettle' }, { overrideIdlePrompt: true });
      return {
        context: {
          ...ctx,
          state: nextState,
          source: 'user',
          bubble: speech ? speech.bubble : ctx.bubble,
          bubbleId: speech ? speech.bubbleId : ctx.bubbleId,
          bubbleMode: speech?.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech ? speech.lastBubbleAt : ctx.lastBubbleAt,
          lastVariantByKey: speech ? speech.lastVariantByKey : ctx.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          dizzyUntil: 0,
          postDizzyState: null,
          expressionOverride: null,
        },
        effect: {
          dismissOldBubbleFirst: speech?.dismissOld ?? false,
          bubbleChanged: speech?.changed ?? false,
          bubbleSuppressedByCooldown: speech?.suppressed ?? false,
          triggeredHop: false,
          actionLog: `Dizzy settled -> ${nextState}`,
        },
      };
    }

    // Escape cancels drag: revert without drop reaction
    case 'DRAG_CANCEL': {
      if (ctx.state !== 'carried') return { context: ctx, effect: null };
      const restored = ctx.preDragState && ctx.preDragState !== 'carried'
        ? ctx.preDragState
        : getRestingState(ctx);
      return {
        context: {
          ...ctx,
          state: restored,
          source: restored === 'sleepy' || restored === 'sleeping' ? 'idle' : 'user',
          grabTimestamps: ctx.grabTimestamps.slice(0, -1),
          carryMood: null,
          dizzyUntil: 0,
          postDizzyState: null,
          preDragState: null,
          userHoldUntil: event.now + 1000,
        },
        effect: {
          dismissOldBubbleFirst: false,
          bubbleChanged: false,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Drag cancelled (Escape) -> ${restored}`,
        },
      };
    }

    // Keyboard Shift+Arrow move
    case 'POSITION_MOVE': {
      if (ctx.state === 'sleeping' || (ctx.state === 'sleepy' && ctx.idleStagesFired.sleepy)) {
        return reduceBiyooBrain(ctx, { type: 'WAKE_INPUT', now: event.now });
      }
      if (ctx.state === 'carried') return { context: ctx, effect: null };
      const resetStages = { curious: false, sleepy: false, sleeping: false };
      if (ctx.source === 'idle' && ctx.state === 'curious' && ctx.bubbleMode === 'normal') {
        const resting = getRestingState(ctx);
        return {
          context: {
            ...ctx,
            state: resting,
            source: 'user',
            hasInteractedWithBiyoo: true,
            bubble: null,
            pointingArm: null,
            expressionOverride: null,
            idleStagesFired: resetStages,
          },
          effect: {
            dismissOldBubbleFirst: ctx.bubble !== null,
            bubbleChanged: ctx.bubble !== null,
            bubbleSuppressedByCooldown: false,
            triggeredHop: false,
            actionLog: `Keyboard move -> ${resting}`,
          },
        };
      }
      return {
        context: { ...ctx, hasInteractedWithBiyoo: true, idleStagesFired: resetStages },
        effect: null,
      };
    }

    case 'SESSION_INFO': {
      return {
        context: {
          ...ctx,
          visitCount: event.visitCount,
          visitorRole: event.visitorRole ?? ctx.visitorRole,
          intentDismissed: event.intentDismissed ?? ctx.intentDismissed,
          viewedProjects: event.viewedProjects ?? ctx.viewedProjects,
          doubleTapOpened: event.doubleTapOpened ?? ctx.doubleTapOpened,
        },
        effect: null,
      };
    }

    case 'DOUBLE_TAP_OPENED': {
      if (ctx.doubleTapOpened) return { context: ctx, effect: null };
      return {
        context: { ...ctx, doubleTapOpened: true },
        effect: null,
      };
    }

    case 'DOUBLE_TAP_REMINDER': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        ctx.tourActive ||
        ctx.state === 'carried' ||
        ctx.state === 'dizzy' ||
        ctx.bubble !== null ||
        ctx.doubleTapOpened ||
        ctx.doubleTapReminderCount >= MAX_DOUBLE_TAP_REMINDERS_PER_VISIT
      ) {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(
        ctx,
        event.now,
        { key: 'doubleTapReminder' },
        { bypassCooldown: true }
      );
      if (!speech.changed) {
        return { context: ctx, effect: null };
      }
      return {
        context: {
          ...ctx,
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: 'normal',
          lastBubbleAt: speech.lastBubbleAt,
          lastBubbleKey: speech.lastBubbleKey,
          lastVariantByKey: speech.lastVariantByKey,
          doubleTapReminderCount: ctx.doubleTapReminderCount + 1,
          lastDoubleTapReminderAt: event.now,
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: true,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Idle double-tap reminder (#${ctx.doubleTapReminderCount + 1})`,
        },
      };
    }

    // First visit (~6s idle on hero, never on return visits)
    case 'HERO_INTENT_PROMPT': {
      if (
        ctx.quietMode ||
        ctx.qaActive ||
        ctx.tourActive ||
        ctx.state === 'carried' ||
        ctx.state === 'dizzy' ||
        ctx.visitCount >= 2 ||
        ctx.visitorRole !== null ||
        ctx.intentDismissed ||
        ctx.intentPrompted ||
        ctx.hasLeftHero ||
        ctx.activeSection !== 'hero' ||
        event.now < ctx.userHoldUntil ||
        event.now < ctx.wakeLockUntil
      ) {
        return { context: ctx, effect: null };
      }

      const speech = trySetSpeech(
        ctx,
        event.now,
        { key: 'intentPrompt' },
        { idleScale: event.idleScale, unprompted: true }
      );
      if (speech.suppressed) {
        return { context: ctx, effect: null };
      }
      return {
        context: {
          ...ctx,
          state: 'curious',
          source: 'idle',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: 'intent-prompt',
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          unpromptedBubblesCount: speech.unpromptedBubblesCount,
          intentPrompted: true,
          pointingArm: null,
          expressionOverride: null,
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: "First-visit ~6s hero prompt -> \"Who's visiting?\"",
        },
      };
    }

    case 'DISMISS_INTENT_PROMPT': {
      const hadBubble = ctx.bubble !== null;
      const resting = getRestingState(ctx);
      return {
        context: {
          ...ctx,
          state: resting,
          source: 'user',
          hasInteractedWithBiyoo: true,
          bubble: null,
          bubbleMode: 'normal',
          bubbleId: hadBubble ? ctx.bubbleId + 1 : ctx.bubbleId,
          intentDismissed: true,
          pointingArm: null,
          expressionOverride: null,
        },
        effect: {
          dismissOldBubbleFirst: hadBubble,
          bubbleChanged: hadBubble,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: 'Onboarding prompt skipped',
        },
      };
    }

    case 'SET_VISITOR_ROLE': {
      const role = event.role;
      const bypass = true;
      const key: BiyooLineKey =
        role === 'recruiter'
          ? 'recruiterOffer'
          : role === 'engineer'
          ? 'engineerOffer'
          : 'justLookingAck';
      const nextMode: BiyooBubbleMode =
        role === 'recruiter'
          ? 'recruiter-offer'
          : role === 'engineer'
          ? 'engineer-links'
          : 'normal';
      const nextState: BiyooBrainState =
        role === 'recruiter' ? 'happy' : role === 'engineer' ? 'curious' : getRestingState(ctx);
      const speech = trySetSpeech(ctx, event.now, { key }, { bypassCooldown: bypass });
      return {
        context: {
          ...ctx,
          visitorRole: role,
          hasInteractedWithBiyoo: true,
          intentPrompted: true,
          tourActive: false,
          state: nextState,
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: nextMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + (role === 'just-looking' ? USER_REACTION_HOLD_MS : 60_000),
          hopNonce: role === 'recruiter' ? ctx.hopNonce + 1 : ctx.hopNonce,
          pointingArm: null,
          expressionOverride: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: role === 'recruiter',
          actionLog: `Visitor role set -> ${role}${event.fromPanel ? ' (from panel)' : ''}`,
        },
      };
    }

    case 'TOUR_START': {
      const step = BIYOO_TOUR_STEPS[0];
      const speech = trySetSpeech(ctx, event.now, { key: step.lineKey }, { bypassCooldown: true });
      const viewedWithStep =
        isProjectSection(step.sectionId) && !ctx.viewedProjects.includes(step.sectionId)
          ? [...ctx.viewedProjects, step.sectionId]
          : ctx.viewedProjects;
      return {
        context: {
          ...ctx,
          tourActive: true,
          hasInteractedWithBiyoo: true,
          tourStepIndex: 0,
          activeSection: step.sectionId,
          viewedProjects: viewedWithStep,
          state: step.state, // 'excited' on first tour step
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: 'tour-step',
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          pointingArm: 'left',
          hopNonce: ctx.hopNonce + 1,
          expressionOverride: null,
          userHoldUntil: event.now + 60_000,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: `Tour started step 1/${BIYOO_TOUR_STEPS.length} (#${step.domId}) -> ${step.state}`,
        },
      };
    }

    case 'TOUR_NEXT': {
      if (!ctx.tourActive) return { context: ctx, effect: null };
      const nextIdx = ctx.tourStepIndex + 1;
      if (nextIdx >= BIYOO_TOUR_STEPS.length) {
        // Tour finished -> proud + restore position
        const speech = trySetSpeech(ctx, event.now, { key: 'tourFinishedProud' }, { bypassCooldown: true });
        return {
          context: {
            ...ctx,
            tourActive: false,
            tourStepIndex: 0,
            state: 'proud',
            source: 'user',
            bubble: speech.bubble,
            bubbleId: speech.bubbleId,
            bubbleMode: 'normal',
            lastBubbleAt: speech.lastBubbleAt,
            lastVariantByKey: speech.lastVariantByKey,
            pointingArm: null,
            expressionOverride: null,
            hopNonce: ctx.hopNonce + 1,
            userHoldUntil: event.now + USER_REACTION_HOLD_MS,
            wakeLockUntil: event.now + USER_REACTION_HOLD_MS,
          },
          effect: {
            dismissOldBubbleFirst: speech.dismissOld,
            bubbleChanged: speech.changed,
            bubbleSuppressedByCooldown: speech.suppressed,
            triggeredHop: true,
            actionLog: 'Tour finished -> proud',
          },
        };
      }

      const step = BIYOO_TOUR_STEPS[nextIdx];
      const speech = trySetSpeech(ctx, event.now, { key: step.lineKey }, { bypassCooldown: true });
      const viewedWithStep =
        isProjectSection(step.sectionId) && !ctx.viewedProjects.includes(step.sectionId)
          ? [...ctx.viewedProjects, step.sectionId]
          : ctx.viewedProjects;
      return {
        context: {
          ...ctx,
          tourActive: true,
          tourStepIndex: nextIdx,
          activeSection: step.sectionId,
          viewedProjects: viewedWithStep,
          state: step.state,
          source: 'user',
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: 'tour-step',
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          pointingArm: 'left',
          expressionOverride: null,
          userHoldUntil: event.now + 60_000,
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: step.state === 'proud',
          actionLog: `Tour step ${nextIdx + 1}/${BIYOO_TOUR_STEPS.length} (#${step.domId}) -> ${step.state}`,
        },
      };
    }

    case 'TOUR_EXIT': {
      if (!ctx.tourActive && ctx.bubbleMode !== 'recruiter-offer') {
        return { context: ctx, effect: null };
      }
      const resting = getRestingState(ctx);
      const hadBubble = ctx.bubble !== null;
      return {
        context: {
          ...ctx,
          tourActive: false,
          hasInteractedWithBiyoo: true,
          tourStepIndex: 0,
          state: resting,
          source: 'user',
          bubble: null,
          bubbleMode: 'normal',
          bubbleId: hadBubble ? ctx.bubbleId + 1 : ctx.bubbleId,
          pointingArm: null,
          expressionOverride: null,
          userHoldUntil: event.now + 1000,
        },
        effect: {
          dismissOldBubbleFirst: hadBubble,
          bubbleChanged: hadBubble,
          bubbleSuppressedByCooldown: false,
          triggeredHop: false,
          actionLog: `Tour ${event.reason === 'skip' ? 'skipped' : 'exited'} -> ${resting}`,
        },
      };
    }

    case 'PROOF_LINK_OPENED': {
      if (ctx.quietMode || ctx.state === 'carried') {
        return { context: ctx, effect: null };
      }
      const speech = trySetSpeech(
        ctx,
        event.now,
        { key: 'proofOpenedProud' },
        { idleScale: event.idleScale }
      );
      return {
        context: {
          ...ctx,
          state: 'proud',
          source: 'user',
          hasInteractedWithBiyoo: true,
          bubble: ctx.qaActive ? ctx.bubble : speech.bubble,
          bubbleId: ctx.qaActive ? ctx.bubbleId : speech.bubbleId,
          bubbleMode: !ctx.qaActive && speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: ctx.qaActive ? ctx.lastBubbleAt : speech.lastBubbleAt,
          lastVariantByKey: ctx.qaActive ? ctx.lastVariantByKey : speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + USER_REACTION_HOLD_MS,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          expressionOverride: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: !ctx.qaActive && speech.dismissOld,
          bubbleChanged: !ctx.qaActive && speech.changed,
          bubbleSuppressedByCooldown: ctx.qaActive || speech.suppressed,
          triggeredHop: true,
          actionLog: 'Proof/repo link opened -> proud',
        },
      };
    }

    case 'SHOW_ME_SECTION': {
      const arm = event.arm ?? 'left';
      const targetState = SECTION_TO_BRAIN_STATE[event.sectionId] ?? 'happy';
      const speech = trySetSpeech(
        ctx,
        event.now,
        { key: 'showMePointing' },
        { bypassCooldown: true, overrideIdlePrompt: true }
      );
      return {
        context: {
          ...ctx,
          activeSection: event.sectionId,
          state: targetState,
          source: 'user',
          hasInteractedWithBiyoo: true,
          tourActive: false,
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastVariantByKey: speech.lastVariantByKey,
          pointingArm: arm,
          expressionOverride: null,
          userHoldUntil: event.now + 4500,
          wakeLockUntil: event.now + 4500,
          hopNonce: ctx.hopNonce + 1,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: `Show me -> #${event.sectionId} (arm=${arm})`,
        },
      };
    }

    case 'EASTER_EGG': {
      if (ctx.quietMode || ctx.state === 'carried') {
        return { context: ctx, effect: null };
      }
      const key: BiyooLineKey = event.egg === 'konami' ? 'easterEggKonami' : 'easterEgg7Clicks';
      const nextState: BiyooBrainState = event.egg === 'konami' ? 'excited' : 'surprised';
      const speech = trySetSpeech(
        ctx,
        event.now,
        { key },
        {
          idleScale: event.idleScale,
          overrideIdlePrompt: true,
          overrideClickBubble: event.egg === '7-clicks',
        }
      );
      return {
        context: {
          ...ctx,
          state: nextState,
          source: 'user',
          hasInteractedWithBiyoo: true,
          bubble: speech.bubble,
          bubbleId: speech.bubbleId,
          bubbleMode: speech.changed ? 'normal' : ctx.bubbleMode,
          lastBubbleAt: speech.lastBubbleAt,
          lastBubbleKey: speech.changed ? key : ctx.lastBubbleKey,
          lastVariantByKey: speech.lastVariantByKey,
          userHoldUntil: event.now + USER_REACTION_HOLD_MS,
          wakeLockUntil: event.now + USER_REACTION_HOLD_MS,
          hopNonce: ctx.hopNonce + 1,
          pointingArm: null,
          expressionOverride: null,
          idleStagesFired: { curious: false, sleepy: false, sleeping: false },
        },
        effect: {
          dismissOldBubbleFirst: speech.dismissOld,
          bubbleChanged: speech.changed,
          bubbleSuppressedByCooldown: speech.suppressed,
          triggeredHop: true,
          actionLog: `Easter egg (${event.egg}) -> ${nextState}${speech.suppressed ? ' [cooldown]' : ''}`,
        },
      };
    }

    default:
      return { context: ctx, effect: null };
  }
}
