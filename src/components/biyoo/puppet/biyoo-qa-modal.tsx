'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  searchBiyooKb,
  kbEntries,
  type BiyooQaResult,
  type BiyooKbEntry,
  type BiyooFallbackChip,
  type BiyooReceipt,
} from './biyoo-qa-matcher';
import type { BiyooExpressionName } from './types';
import type { BiyooVisitorRole } from './biyoo-brain';
import { BIYOO_PRESETS } from './presets';
import { BiyooFace } from './biyoo-face';
import { projects } from '@/content/projects';

export type BiyooQaTailEdge = 'bottom' | 'top' | 'left' | 'right';

export interface BiyooQaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExpressionChange: (expression: BiyooExpressionName) => void;
  triggerElement?: HTMLElement | null;
  onReturnFocus?: () => void;
  currentExpression?: BiyooExpressionName;
  reducedMotion?: boolean;
  anchorStyle?: React.CSSProperties;
  tailEdge?: BiyooQaTailEdge;
  tailOffset?: number;
  transformOrigin?: string;
  visitorRole?: BiyooVisitorRole | null;
  onSelectVisitorRole?: (role: BiyooVisitorRole) => void;
  onShowMeSection?: (sectionHref: string) => void;
  isMobile?: boolean;
  quietMode?: boolean;
  onToggleQuietMode?: () => void;
  onResetPosition?: () => void;
  isUserPositioned?: boolean;
}

interface ChatMessage {
  id: string;
  role: 'visitor' | 'biyoo';
  text: string;
  displayedText: string;
  matched?: boolean;
  entryId?: string;
  chunkId?: string;
  sourceLabel?: string;
  sourceHref?: string;
  receipts?: BiyooReceipt[];
  fallbackChips?: BiyooFallbackChip[];
  isTyping?: boolean;
}

interface ExtraReceiptLink {
  label: string;
  href: string;
  external: boolean;
}

const DEFAULT_SUGGESTED_QUESTIONS = [
  'Who is Sumit?',
  'What is Ratify?',
  'How does iac-verifier work?',
  'Where are the receipts?',
];

const ENTRY_TO_PROJECT_ID: Record<string, string> = {
  'edge-cloud': 'edge-cloud',
  'ratify-raft': 'ratify',
  'iac-verifier-z3': 'iac-verifier',
};

const SMUG_ENTRY_IDS = new Set([
  'edge-cloud',
  'ratify-raft',
  'iac-verifier-z3',
  'strongest-evidence',
  'kb-proj-edge-cloud',
  'kb-proj-edge-cloud-benchmarks',
  'kb-proj-ratify',
  'kb-proj-ratify-proofs',
  'kb-proj-iac-verifier',
  'kb-portfolio-evidence',
]);

function getExtraReceipts(entryId?: string): ExtraReceiptLink[] {
  if (!entryId) return [];
  const projectId = ENTRY_TO_PROJECT_ID[entryId];
  if (!projectId) return [];
  const proj = projects.find((p) => p.id === projectId);
  if (!proj) return [];

  const extras: ExtraReceiptLink[] = [];
  if (proj.links.proof) {
    extras.push({ label: 'Proof', href: proj.links.proof, external: true });
  }
  if (proj.links.benchmark) {
    extras.push({ label: 'Benchmark', href: proj.links.benchmark, external: true });
  }
  if (proj.links.repo) {
    extras.push({ label: 'Repo', href: proj.links.repo, external: true });
  }
  return extras.slice(0, 2);
}

export function BiyooQaModal({
  isOpen,
  onClose,
  onExpressionChange,
  triggerElement,
  onReturnFocus,
  currentExpression = 'neutral',
  reducedMotion = false,
  anchorStyle,
  tailEdge = 'bottom',
  tailOffset = 280,
  transformOrigin = 'bottom right',
  visitorRole = null,
  onSelectVisitorRole,
  onShowMeSection,
  isMobile = false,
  quietMode = false,
  onToggleQuietMode,
  onResetPosition,
  isUserPositioned = false,
}: BiyooQaModalProps) {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showMoreChips, setShowMoreChips] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgSeqRef = useRef(0);

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current !== null) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTypingTimer();
  }, [clearTypingTimer]);

  // Focus textarea on open; clear any running typing timer when closed
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => clearTimeout(t);
    } else {
      clearTypingTimer();
    }
  }, [isOpen, clearTypingTimer]);

  // Auto-resize textarea cleanly up to 3 lines
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(76, Math.max(36, el.scrollHeight))}px`;
  }, [query]);

  // Keep message history scrolled to newest line
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el || messages.length === 0) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, showMoreChips]);

  const handleClose = useCallback(() => {
    clearTypingTimer();
    onClose();
    if (onReturnFocus) {
      setTimeout(() => {
        onReturnFocus();
      }, 10);
    } else if (triggerElement && typeof triggerElement.focus === 'function') {
      setTimeout(() => {
        triggerElement.focus();
      }, 10);
    }
  }, [clearTypingTimer, onClose, onReturnFocus, triggerElement]);

  const appendAnswerWithTyping = useCallback(
    (questionText: string, searchRes: BiyooQaResult) => {
      clearTypingTimer();

      const visitorId = `v-${++msgSeqRef.current}`;
      const biyooId = `b-${++msgSeqRef.current}`;
      const fullAnswer = searchRes.answer;
      const primaryChunkId = searchRes.chunks?.[0]?.id;
      const isSmug = Boolean(
        (searchRes.entry && SMUG_ENTRY_IDS.has(searchRes.entry.id)) ||
          (primaryChunkId && SMUG_ENTRY_IDS.has(primaryChunkId))
      );
      const finalExpr: BiyooExpressionName = searchRes.matched
        ? isSmug
          ? 'smug'
          : 'happy'
        : 'deadpan';

      const visitorMsg: ChatMessage = {
        id: visitorId,
        role: 'visitor',
        text: questionText,
        displayedText: questionText,
      };

      // Complete any previously unfinished typing message cleanly
      const finalizePrevious = (prev: ChatMessage[]): ChatMessage[] =>
        prev.map((m) =>
          m.isTyping ? { ...m, displayedText: m.text, isTyping: false } : m
        );

      setShowMoreChips(false);

      if (reducedMotion) {
        const biyooMsg: ChatMessage = {
          id: biyooId,
          role: 'biyoo',
          text: fullAnswer,
          displayedText: fullAnswer,
          matched: searchRes.matched,
          entryId: searchRes.entry?.id,
          chunkId: primaryChunkId,
          sourceLabel: searchRes.sourceLabel,
          sourceHref: searchRes.sourceHref,
          receipts: searchRes.receipts,
          fallbackChips: searchRes.fallbackChips,
          isTyping: false,
        };
        setMessages((prev) => [...finalizePrevious(prev), visitorMsg, biyooMsg]);
        setLiveAnnouncement(fullAnswer);
        onExpressionChange(finalExpr);
        return;
      }

      // Thinking face while typing out Biyoo's answer
      onExpressionChange('confused');
      const initialChars = Math.min(fullAnswer.length, 3);
      const biyooMsg: ChatMessage = {
        id: biyooId,
        role: 'biyoo',
        text: fullAnswer,
        displayedText: fullAnswer.slice(0, initialChars),
        matched: searchRes.matched,
        entryId: searchRes.entry?.id,
        chunkId: primaryChunkId,
        sourceLabel: searchRes.sourceLabel,
        sourceHref: searchRes.sourceHref,
        receipts: searchRes.receipts,
        fallbackChips: searchRes.fallbackChips,
        isTyping: initialChars < fullAnswer.length,
      };
      setMessages((prev) => [...finalizePrevious(prev), visitorMsg, biyooMsg]);

      if (initialChars >= fullAnswer.length) {
        setLiveAnnouncement(fullAnswer);
        onExpressionChange(finalExpr);
        return;
      }

      let cursor = initialChars;
      const step = Math.max(2, Math.ceil(fullAnswer.length / 42));
      typingTimerRef.current = setInterval(() => {
        cursor = Math.min(fullAnswer.length, cursor + step);
        const done = cursor >= fullAnswer.length;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === biyooId
              ? {
                  ...m,
                  displayedText: fullAnswer.slice(0, cursor),
                  isTyping: !done,
                }
              : m
          )
        );
        if (done) {
          clearTypingTimer();
          setLiveAnnouncement(fullAnswer);
          onExpressionChange(finalExpr);
        }
      }, 20);
    },
    [clearTypingTimer, onExpressionChange, reducedMotion]
  );

  const handleAsk = useCallback(
    (questionText: string) => {
      const q = questionText.trim();
      if (!q) return;
      const searchRes = searchBiyooKb(q);

      if (process.env.NODE_ENV !== 'production') {
        console.debug('[BiyooQA]', q, 'score:', searchRes.score, 'matched:', searchRes.matched);
      }

      setQuery('');
      appendAnswerWithTyping(q, searchRes);
    },
    [appendAnswerWithTyping]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(query);
  };

  const handleChipClick = (questionText: string, exactEntry?: BiyooKbEntry) => {
    const found =
      exactEntry || kbEntries.find((entry) => entry.questions.includes(questionText));
    if (found) {
      const exactResult: BiyooQaResult = {
        matched: true,
        score: 5.0,
        secondScore: 0.0,
        coverage: 1.0,
        reason: 'matched',
        entry: found,
        answer: found.answer,
        sourceLabel: found.sourceLabel,
        sourceHref: found.sourceHref,
        receipts: [
          {
            label: found.sourceLabel,
            href: found.sourceHref,
            chunkId: found.id,
            source: 'kb-chip',
          },
        ],
      };
      setQuery('');
      appendAnswerWithTyping(questionText, exactResult);
      inputRef.current?.focus();
    } else {
      handleAsk(questionText);
      inputRef.current?.focus();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setQuery(e.target.value);
    if (!typingTimerRef.current) {
      onExpressionChange('curious');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAsk(query);
    }
  };

  // Keyboard navigation & Focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  // Outside click/tap to close (ignore detached targets removed by chip clicks / re-renders)
  const pointerDownInsideRef = useRef(false);
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownCapture = (e: PointerEvent) => {
      const target = e.target as Node | null;
      pointerDownInsideRef.current = Boolean(
        target && modalRef.current && modalRef.current.contains(target)
      );
    };

    const handleOutside = (e: Event) => {
      const target = e.target as Node | null;
      if (!target || !target.isConnected) return;
      if (e.type === 'click' && pointerDownInsideRef.current) {
        pointerDownInsideRef.current = false;
        return;
      }
      if (
        modalRef.current &&
        !modalRef.current.contains(target) &&
        (!triggerElement || !triggerElement.contains(target))
      ) {
        handleClose();
      }
    };

    document.addEventListener('pointerdown', handlePointerDownCapture, true);
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('click', handleOutside);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDownCapture, true);
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('click', handleOutside);
    };
  }, [isOpen, handleClose, triggerElement]);

  if (!isOpen) return null;

  const biyooMessages = messages.filter((m) => m.role === 'biyoo');
  const hasAnsweredYet = biyooMessages.length > 0;
  const latestBiyoo = hasAnsweredYet ? biyooMessages[biyooMessages.length - 1] : null;
  const isCurrentlyTyping = Boolean(latestBiyoo?.isTyping);
  const activeFallbackChips =
    latestBiyoo && latestBiyoo.fallbackChips?.length
      ? latestBiyoo.fallbackChips
      : null;

  const statusText = isCurrentlyTyping
    ? 'Thinking...'
    : latestBiyoo
    ? latestBiyoo.matched
      ? 'Archivist · receipt ready'
      : 'Archivist · no receipt'
    : 'Archivist · listening';

  const avatarParams = BIYOO_PRESETS[currentExpression] ?? BIYOO_PRESETS.neutral;

  const renderTailStyle = (): React.CSSProperties => {
    const clampedOffset = Math.max(22, tailOffset);
    if (tailEdge === 'bottom') {
      return { left: `${clampedOffset - 6}px`, bottom: '-7px' };
    }
    if (tailEdge === 'top') {
      return { left: `${clampedOffset - 6}px`, top: '-7px' };
    }
    if (tailEdge === 'left') {
      return { top: `${clampedOffset - 6}px`, left: '-7px' };
    }
    return { top: `${clampedOffset - 6}px`, right: '-7px' };
  };

  const tailBorderClass =
    tailEdge === 'bottom'
      ? 'border-r border-b border-star/45'
      : tailEdge === 'top'
      ? 'border-l border-t border-star/45'
      : tailEdge === 'left'
      ? 'border-l border-b border-star/45'
      : 'border-r border-t border-star/45';

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="biyoo-qa-title"
      data-testid="biyoo-qa-panel"
      data-tail-edge={tailEdge}
      style={{
        ...anchorStyle,
        transformOrigin,
        animation: reducedMotion
          ? 'none'
          : 'biyoo-qa-spring-in 240ms cubic-bezier(0.22, 1.28, 0.36, 1) forwards',
      }}
      className="biyoo-qa-panel-dock pointer-events-auto select-none rounded-md bg-[#0B0F17]/95 backdrop-blur-md border border-star/45 shadow-[0_14px_40px_rgba(0,0,0,0.72),0_0_24px_rgba(94,225,230,0.09)] text-feather font-ui flex flex-col"
    >
      {/* Subtle archival paper scanlines */}
      <div
        className="pointer-events-none absolute inset-0 system-window-scanlines opacity-35 rounded-md"
        aria-hidden="true"
      />

      {/* Archival Corner Brackets (matching Constellation card) */}
      <span
        className="pointer-events-none absolute -top-[1px] -left-[1px] h-2.5 w-2.5 border-t-2 border-l-2 border-star"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -top-[1px] -right-[1px] h-2.5 w-2.5 border-t-2 border-r-2 border-star"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2.5 w-2.5 border-b-2 border-l-2 border-star"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2.5 w-2.5 border-b-2 border-r-2 border-star"
        aria-hidden="true"
      />

      {/* Pointing tail anchored toward Biyoo */}
      <span
        data-testid="biyoo-qa-tail"
        data-tail-edge={tailEdge}
        aria-hidden="true"
        style={renderTailStyle()}
        className={`pointer-events-none absolute w-3 h-3 rotate-45 bg-[#0B0F17] ${tailBorderClass}`}
      />

      {/* Header with Biyoo mood avatar, serif title, and quiet status line */}
      <div
        data-testid="biyoo-qa-header"
        className="relative z-10 flex items-center justify-between gap-1.5 sm:gap-2.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 border-b border-line/80 bg-ink/80 rounded-t-md shrink-0 min-w-0"
      >
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <div
            data-testid="biyoo-qa-avatar"
            data-avatar-expression={currentExpression}
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#f5efe4] border border-star/50 shrink-0 overflow-hidden shadow-inner flex items-center justify-center"
          >
            <svg viewBox="220 270 590 450" className="w-full h-full block" aria-hidden="true">
              <circle cx="515" cy="515" r="340" fill="#f6efe2" />
              <BiyooFace params={avatarParams} reducedMotion={reducedMotion} />
            </svg>
          </div>
          <div className="min-w-0">
            <h2
              id="biyoo-qa-title"
              className="font-display text-xs sm:text-sm font-bold tracking-wider text-feather leading-tight whitespace-nowrap"
            >
              Ask Biyoo
            </h2>
            <p
              data-testid="biyoo-qa-status"
              className="font-mono text-[10px] tracking-wide text-mist leading-snug break-words mt-0.5"
            >
              {statusText}
            </p>
          </div>
        </div>

        <div className="flex items-center shrink-0">
          {isMobile && onToggleQuietMode && (
            <button
              type="button"
              data-testid="biyoo-qa-quiet-toggle"
              onClick={onToggleQuietMode}
              aria-label={quietMode ? 'Turn Biyoo on' : 'Turn Biyoo off'}
              aria-pressed={quietMode}
              title={quietMode ? 'Turn Biyoo on' : 'Turn Biyoo off'}
              className="md:hidden w-[44px] h-[44px] min-w-[44px] min-h-[44px] -my-2 inline-flex items-center justify-center rounded border border-transparent bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star shrink-0"
            >
              <span
                className={`w-7 h-7 rounded-md border inline-flex items-center justify-center transition-colors ${
                  quietMode
                    ? 'border-amber-400/50 bg-amber-500/10 text-amber-300'
                    : 'border-line bg-ink-2/90 text-star hover:border-star/60'
                }`}
                aria-hidden="true"
              >
                {quietMode ? (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                )}
              </span>
            </button>
          )}

          {isMobile && onResetPosition && (
            <button
              type="button"
              data-testid="biyoo-qa-reset-position"
              onClick={onResetPosition}
              aria-label="Reset position"
              title="Reset position"
              className={`md:hidden w-[44px] h-[44px] min-w-[44px] min-h-[44px] -my-2 inline-flex items-center justify-center rounded border border-transparent bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star shrink-0 ${
                isUserPositioned ? 'text-feather' : 'opacity-65'
              }`}
            >
              <span
                className="w-7 h-7 rounded-md border border-line bg-ink-2/90 hover:border-star/60 text-mist hover:text-star inline-flex items-center justify-center transition-colors"
                aria-hidden="true"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </span>
            </button>
          )}

          <button
            ref={closeButtonRef}
            type="button"
            data-testid="biyoo-qa-close"
            onClick={handleClose}
            aria-label="Close question dialog"
            className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] -my-2 md:-mr-2 inline-flex items-center justify-center rounded border border-transparent text-mist hover:text-star hover:border-star/40 hover:bg-ink-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star shrink-0"
          >
            <span
              className={
                isMobile
                  ? 'w-7 h-7 rounded-md border border-transparent hover:border-star/40 inline-flex items-center justify-center text-sm font-mono leading-none'
                  : 'text-sm font-mono leading-none'
              }
              aria-hidden="true"
            >
              ✕
            </span>
          </button>
        </div>
      </div>

      {/* Visitor intent mode switcher (remembered in localStorage) */}
      {onSelectVisitorRole && (
        <div
          data-testid="biyoo-qa-role-bar"
          className="relative z-10 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-2.5 sm:px-3.5 py-1.5 border-b border-line/60 bg-ink-2/60 shrink-0"
        >
          <span className="font-mono text-[10px] uppercase tracking-wider text-mist/80 shrink-0">
            Mode:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap justify-start sm:justify-end min-w-0">
            {(
              [
                { id: 'recruiter', label: 'Recruiter' },
                { id: 'engineer', label: 'Engineer' },
                { id: 'just-looking', label: 'Just looking' },
              ] as const
            ).map((opt) => {
              const active = visitorRole === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`biyoo-qa-role-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => onSelectVisitorRole(opt.id)}
                  className={`min-h-[38px] sm:min-h-[44px] sm:-my-1 px-2 py-1.5 inline-flex items-center justify-center rounded font-mono text-[10px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star ${
                    active
                      ? 'border border-star/70 bg-star/20 text-star font-semibold'
                      : 'border border-line/80 bg-ink/80 text-mist hover:text-feather hover:border-star/45'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Screen-reader polite announcer for completed answers */}
      <div
        aria-live="polite"
        aria-atomic="true"
        data-testid="biyoo-qa-live-region"
        className="sr-only"
      >
        {liveAnnouncement}
      </div>

      {/* Scrollable Conversation Area (ONLY inner scroll container; zero horizontal overflow) */}
      <div
        ref={messagesContainerRef}
        data-testid="biyoo-qa-messages"
        className="relative z-10 flex-1 min-h-[76px] sm:min-h-[88px] overflow-y-auto overflow-x-hidden biyoo-qa-scroll px-3 sm:px-3.5 py-2 sm:py-3 space-y-2.5"
      >
        {messages.length === 0 ? (
          <div className="border-l-2 border-star/40 pl-2.5 py-0.5 text-xs text-mist leading-relaxed">
            <span className="block font-mono text-[10px] uppercase tracking-widest text-star/85 mb-1">
              [ARCHIVE CHANNEL · LOCAL KB]
            </span>
            Ask about Sumit&apos;s systems, formal proofs, or how every claim here is verified.
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'visitor') {
              return (
                <div
                  key={msg.id}
                  data-testid="biyoo-qa-visitor-msg"
                  className="ml-auto max-w-[88%] rounded-md border border-star/35 bg-star/10 px-3 py-2 text-xs text-feather leading-relaxed break-words whitespace-pre-wrap"
                >
                  <span className="block font-mono text-[9px] uppercase tracking-widest text-star/80 mb-0.5">
                    Reader
                  </span>
                  {msg.displayedText}
                </div>
              );
            }

            const primaryHref = msg.receipts?.[0]?.href || msg.sourceHref;
            const primaryLabel = msg.receipts?.[0]?.label || msg.sourceLabel;
            const secondaryReceipts = (msg.receipts || [])
              .slice(1, 3)
              .map((r) => ({
                label: r.label,
                href: r.href,
                external: /^https?:\/\//i.test(r.href) || r.href.endsWith('.pdf'),
              }));
            const extraReceipts = msg.matched
              ? [
                  ...secondaryReceipts,
                  ...getExtraReceipts(msg.entryId).filter(
                    (e) => e.href !== primaryHref && !secondaryReceipts.some((s) => s.href === e.href)
                  ),
                ].slice(0, 2)
              : secondaryReceipts.slice(0, 2);

            return (
              <div
                key={msg.id}
                data-testid="biyoo-qa-answer"
                className={`w-full rounded-md border px-3 py-2.5 text-xs leading-relaxed break-words ${
                  msg.matched
                    ? 'border-line bg-ink-2/90 text-feather'
                    : 'border-amber-500/35 bg-[#151218]/90 text-amber-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`font-mono text-[10px] tracking-wider uppercase font-semibold ${
                      msg.isTyping
                        ? 'text-star'
                        : msg.matched
                        ? 'text-star'
                        : 'text-amber-300'
                    }`}
                  >
                    {msg.isTyping
                      ? '[BIYOO · THINKING]'
                      : msg.matched
                      ? '[BIYOO · ARCHIVE]'
                      : '[BIYOO · NO DIRECT RECEIPT]'}
                  </span>
                </div>

                <p className="font-ui text-xs leading-relaxed break-words text-feather/95">
                  {msg.displayedText}
                  {msg.isTyping && !reducedMotion && (
                    <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-star/80 animate-pulse" aria-hidden="true" />
                  )}
                </p>

                {!msg.isTyping && primaryHref && (
                  <div className="mt-2 pt-1.5 border-t border-line/60 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <a
                      href={primaryHref}
                      data-testid="biyoo-qa-receipt-link"
                      onClick={handleClose}
                      className="min-h-[44px] min-w-[44px] -my-2 py-2 font-mono text-[11px] text-star hover:text-feather underline underline-offset-4 decoration-star/50 hover:decoration-star inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
                    >
                      <span>Receipt &rarr;</span>
                      {primaryLabel && (
                        <span className="text-mist font-normal">({primaryLabel})</span>
                      )}
                    </a>

                    {primaryHref.startsWith('#') && onShowMeSection && (
                      <button
                        type="button"
                        data-testid="biyoo-qa-show-me"
                        onClick={() => onShowMeSection(primaryHref)}
                        className="min-h-[44px] min-w-[44px] -my-2 px-2.5 py-2 font-mono text-[11px] rounded border border-star/45 bg-star/10 text-star hover:bg-star/20 hover:text-feather inline-flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
                      >
                        <span>Show me &rarr;</span>
                      </button>
                    )}

                    {extraReceipts.map((ext) => (
                      <a
                        key={ext.href}
                        href={ext.href}
                        target={ext.external ? '_blank' : undefined}
                        rel={ext.external ? 'noopener noreferrer' : undefined}
                        onClick={!ext.external ? handleClose : undefined}
                        className="min-h-[44px] -my-2 py-2 font-mono text-[10px] text-mist hover:text-star underline underline-offset-4 decoration-line hover:decoration-star inline-flex items-center gap-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
                      >
                        <span>{ext.label}</span>
                        <span aria-hidden="true">{ext.external ? '↗' : '↓'}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Suggestion Chips (min 40px targets) or Collapsed "More questions" row after first answer */}
      <div className="relative z-10 px-3 sm:px-3.5 pb-1.5 sm:pb-2.5 shrink-0">
        {!hasAnsweredYet ? (
          <div data-testid="biyoo-qa-chips">
            <div className="font-mono text-[10px] uppercase tracking-wider text-mist/80 mb-1.5">
              Suggested questions
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  data-testid="biyoo-qa-chip"
                  onClick={() => handleChipClick(q)}
                  className="min-h-[40px] sm:min-h-[44px] max-w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md border border-line bg-ink-2/90 hover:border-star/70 hover:bg-star/10 text-xs font-ui text-feather hover:text-star transition-colors text-left break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : activeFallbackChips ? (
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-mist/80">
              {latestBiyoo?.matched ? 'Inspect project proofs' : 'Nearest archive topics'}
            </div>
            <div data-testid="biyoo-qa-chips" className="flex flex-wrap gap-1.5">
              {activeFallbackChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  data-testid="biyoo-qa-chip"
                  onClick={() => handleChipClick(chip.label, chip.entry)}
                  className="min-h-[40px] sm:min-h-[44px] max-w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md border border-star/35 bg-star/10 hover:border-star/70 hover:bg-star/20 text-xs font-ui text-feather hover:text-star transition-colors text-left break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              data-testid="biyoo-qa-more-toggle"
              aria-expanded={showMoreChips}
              onClick={() => setShowMoreChips((prev) => !prev)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-line/80 bg-ink-2/70 hover:border-star/60 flex items-center justify-between text-[11px] font-mono text-mist hover:text-star transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
            >
              <span>More questions</span>
              <span aria-hidden="true">{showMoreChips ? '▴' : '▾'}</span>
            </button>

            {showMoreChips && (
              <div data-testid="biyoo-qa-chips" className="flex flex-wrap gap-1.5 pt-0.5">
                {DEFAULT_SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    data-testid="biyoo-qa-chip"
                    onClick={() => handleChipClick(q)}
                    className="min-h-[40px] sm:min-h-[44px] max-w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md border border-line bg-ink-2/90 hover:border-star/70 hover:bg-star/10 text-xs font-ui text-feather hover:text-star transition-colors text-left break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Real Textarea Input Bar (Enter sends, Shift+Enter newline) */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 border-t border-line/80 bg-ink/90 px-3 py-2 sm:py-2.5 rounded-b-md shrink-0"
      >
        <label htmlFor="biyoo-question-input" className="sr-only">
          Ask Biyoo a question
        </label>
        <div className="flex items-end gap-2 min-w-0">
          <textarea
            id="biyoo-question-input"
            ref={inputRef}
            rows={1}
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            placeholder="Ask about Ratify, Z3, tech, or Sumit..."
            aria-label="Ask Biyoo a question"
            data-testid="biyoo-qa-input"
            className="biyoo-qa-input-soft flex-1 min-w-0 min-h-[38px] max-h-[76px] resize-none overflow-y-auto overflow-x-hidden biyoo-qa-scroll bg-ink-2 border border-line rounded-md px-3 py-2 text-xs text-feather placeholder:text-mist/60 focus:outline-none focus-visible:outline-none focus-visible:border-star/70 focus-visible:ring-1 focus-visible:ring-star/35 font-ui leading-snug"
          />
          <button
            type="submit"
            aria-label="Submit question"
            data-testid="biyoo-qa-submit"
            className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-md border border-star/50 bg-star/15 hover:bg-star/25 text-star hover:text-feather transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}

export default BiyooQaModal;
