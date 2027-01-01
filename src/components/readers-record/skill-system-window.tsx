"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import type { Skill } from "@/content/types";
import { projects } from "@/content/projects";
import { renderField } from "@/components/ui/fill-badge";
import { useMode } from "@/lib/flags";

export interface SkillSystemWindowProps {
  skill: Skill;
  onClose: () => void;
}

/**
 * SkillSystemWindow Component:
 * Item-inspection popover in ORV SystemWindow style.
 *
 * Rules:
 * - NO levels, grades, bars, percentages, stars, or rarity labels
 * - Keyboard accessible with strict focus trap within the window
 * - Escape closes, Enter/Space supported
 * - Biyoo "proud" reaction triggered when an Evidence link is clicked
 * - Reduced motion disables open animation
 */
export function SkillSystemWindow({ skill, onClose }: SkillSystemWindowProps) {
  const { reducedMotion, mode } = useMode();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  const isDev = process.env.NODE_ENV !== "production";

  const proofProjects = skill.proofProjectIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  // Trigger Biyoo proud reaction when proof link is clicked
  const handleProofClick = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("biyoo:action", {
          detail: { state: "proud", line: "Biyoo!" },
        })
      );
    }
    onClose();
  };

  // Keyboard navigation & strict focus trap within info box
  useEffect(() => {
    previousActiveElementRef.current = document.activeElement as HTMLElement | null;

    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    const focusableElements = dialogEl.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (firstElement) {
      firstElement.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab") {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousActiveElementRef.current) {
        previousActiveElementRef.current.focus();
      }
    };
  }, [onClose]);

  const hasAnimation = !reducedMotion && mode !== "light";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-void/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-dialog-title"
      aria-describedby="skill-dialog-desc"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-lg sm:max-w-2xl rounded border border-star/80 bg-ink/95 backdrop-blur-md shadow-[0_0_32px_rgba(94,225,230,0.25)] select-none ${
          hasAnimation ? "animate-in fade-in zoom-in-95 duration-200" : ""
        }`}
      >
        {/* System Window Scanlines & Corner Ticks */}
        <span
          className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-star"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-star"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-star"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-star"
          aria-hidden="true"
        />

        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-3">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-line/60 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-star animate-pulse" />
            <span className="font-mono text-xs text-star font-bold tracking-widest uppercase">
              [SYSTEM &bull; ITEM INFORMATION]
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-ink-2 text-mist hover:text-feather font-mono text-xs transition-colors focus:outline-none focus:ring-1 focus:ring-star"
            aria-label="Close item inspection dialog (Escape)"
          >
            &#x2715; [ESC]
          </button>
        </div>

        {/* Content Body */}
        <div className="space-y-3">
          <div className="space-y-0.5">
            <span className="font-mono text-xs uppercase tracking-wider text-mist block">
              {skill.category} &bull; {skill.evidenceTag}
            </span>
            <h2
              id="skill-dialog-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-feather leading-tight"
            >
              {skill.name}
            </h2>
          </div>

          {/* Story / Evidence Summary */}
          <div className="space-y-1">
            <span className="font-mono text-xs uppercase tracking-wider text-mist">
              Evidence Summary:
            </span>
            <div
              id="skill-dialog-desc"
              className="font-ui text-xs sm:text-sm text-feather/90 leading-snug bg-ink-2/50 p-2.5 rounded border border-line/40"
            >
              {skill.story ? (
                skill.story
              ) : isDev ? (
                renderField(skill.story)
              ) : (
                <span className="text-mist italic">Story pending confirmation in content bible.</span>
              )}
              {skill.evidenceNote && (
                <span className="block mt-1.5 font-mono text-xs text-mist">
                  Files: {skill.evidenceNote}
                </span>
              )}
            </div>
          </div>

          {/* Evidence / Proof Links */}
          <div className="space-y-1.5 pt-2 border-t border-line/40">
            <span className="font-mono text-xs uppercase tracking-wider text-star font-semibold block">
              Evidence &amp; Verification Proofs:
            </span>

            {proofProjects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {proofProjects.map((proj) => {
                  const targetHref = `/projects/${proj.id}`;
                  return (
                    <Link
                      key={proj.id}
                      href={targetHref}
                      onClick={handleProofClick}
                      className="group flex items-center justify-between gap-2 p-2.5 rounded border border-star/40 bg-star/5 hover:bg-star/15 transition-all text-xs font-mono focus:outline-none focus:ring-2 focus:ring-star"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-feather font-bold group-hover:text-star transition-colors block truncate">
                          {proj.title}
                        </span>
                        <span className="block text-xs text-mist">
                          {proj.status === "flagship" ? "Featured scenario" : "Other project"}
                        </span>
                      </div>
                      <span className="text-star font-semibold shrink-0 group-hover:translate-x-1 transition-transform">
                        &rarr;
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : skill.resumeProof ? (
              <a
                href={skill.resumeProof.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleProofClick}
                className="group flex items-center justify-between gap-2.5 p-2.5 rounded border border-star/40 bg-star/5 hover:bg-star/15 transition-all text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-star"
              >
                <div className="space-y-0.5">
                  <span className="text-feather font-bold group-hover:text-star transition-colors block">
                    {skill.resumeProof.label}
                  </span>
                  <span className="block text-xs text-mist">
                    Coursework &amp; certifications listed on public resume PDF
                  </span>
                </div>
                <span className="text-star font-semibold shrink-0">
                  Open PDF &#x2197;
                </span>
              </a>
            ) : (
              <div className="text-xs font-mono text-mist italic">
                No verified proof project linked.
              </div>
            )}
          </div>
        </div>

        {/* Footer Note */}
        <div className="pt-2.5 border-t border-line/40 flex items-center justify-between font-mono text-xs text-mist">
          <span>CLASSIFICATION: TECHNICAL CAPABILITY</span>
          <span>PRESS [ESC] TO CLOSE</span>
        </div>
        </div>
      </div>
    </div>
  );
}

export default SkillSystemWindow;
