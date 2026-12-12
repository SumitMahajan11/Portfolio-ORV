"use client";

import React from "react";
import type { ConstellationLine } from "@/content/types";
import { useMode } from "@/lib/flags";

export interface ConstellationOverlayProps {
  line: ConstellationLine | null;
  onDismiss?: () => void;
  className?: string;
  introComplete?: boolean;
}

/**
 * ConstellationOverlay:
 * Floating system comment HUD presenting Constellation messages.
 *
 * Rules:
 * - Floating teal system comment style
 * - In reduced motion mode: appears statically without float animation or ping effects
 * - Never renders while intro is active (gate on introComplete)
 * - Auto-hidden by engine or dismissible
 */
export function ConstellationOverlay({
  line,
  onDismiss,
  className = "",
  introComplete = true,
}: ConstellationOverlayProps) {
  const { reducedMotion } = useMode();

  if (!line || !introComplete) return null;

  return (
    <div
      data-testid="constellation-broadcast"
      className={`fixed top-[104px] left-3 right-3 sm:right-auto lg:top-[76px] sm:left-6 md:left-8 z-40 sm:max-w-[360px] pointer-events-auto transition-opacity duration-300 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="relative border border-star/50 bg-[rgba(14,17,24,0.92)] backdrop-blur-md shadow-[0_4px_24px_rgba(94,225,230,0.15)] px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 font-mono">
        {/* Decorative corner brackets in --star teal */}
        <span
          className="pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-t-2 border-l-2 border-star"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -top-[1px] -right-[1px] h-2 w-2 border-t-2 border-r-2 border-star"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2 w-2 border-b-2 border-l-2 border-star"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2 w-2 border-b-2 border-r-2 border-star"
          aria-hidden="true"
        />

        {/* Header tag */}
        <div className="flex items-center justify-between gap-2 border-b border-line/60 pb-1 mb-1">
          <div className="flex items-center gap-1.5 text-star">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full bg-star ${
                reducedMotion ? "" : "animate-ping"
              }`}
            />
            <span className="font-display text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase">
              [CONSTELLATION BROADCAST]
            </span>
          </div>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-mist hover:text-feather text-xs font-mono px-1 transition-colors"
              aria-label="Dismiss constellation comment"
            >
              &times;
            </button>
          )}
        </div>

        {/* Message body */}
        <p className="text-[11px] sm:text-xs text-feather font-mono leading-snug line-clamp-2">
          &ldquo;{line.text}&rdquo;
        </p>

        {/* Footer info */}
        <div className="mt-1.5 hidden items-center justify-between border-t border-line/40 pt-1 font-mono text-[9px] text-mist/90 lg:flex">
          <span>CHANNEL #8612</span>
          <span className="uppercase">{line.context}</span>
        </div>
      </div>
    </div>
  );
}

export default ConstellationOverlay;
