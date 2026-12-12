"use client";

import React from "react";
import type { Project } from "@/content/types";
import { renderField } from "@/components/ui/fill-badge";
import { ProjectActions } from "@/components/project";

export interface SideQuestCardProps {
  project: Project;
  className?: string;
}

/**
 * SideQuestCard Component:
 * Visually quieter secondary project card driven by project content.
 *
 * Rules:
 * - Smaller type, lower-contrast accents, and no large hover effects vs. featured cards
 * - Text contrast maintained at >= 4.5:1 (feather/rim/mist on dark ink)
 * - If repo/demo is null:
 *     - If inDesign === true: show "IN DESIGN" label in production.
 *     - If not verified: hide in production, show [DEV ONLY • UNVERIFIED] in dev.
 */
export function SideQuestCard({ project, className = "" }: SideQuestCardProps) {
  const isDev = process.env.NODE_ENV !== "production";
  const hasLinks = Boolean(project.links.repo || project.links.demo);
  const isExplicitlyInDesign = Boolean(project.inDesign);
  const shouldRender = isDev || (project.published && (hasLinks || isExplicitlyInDesign));

  const handleMouseEnter = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("biyoo:action", {
          detail: { state: "curious", line: "Side quest?" },
        })
      );
    }
  };

  if (!shouldRender) {
    return null;
  }

  const getThemeMeta = (id: string) => {
    switch (id) {
      case "echo":
        return { badge: "Bleach: Inner World / Sword Spirit" };
      case "lumina-clinical":
        return { badge: "One Piece: Winter Drum Island / Offline Care" };
      case "reelclaim":
        return { badge: "Death Note: Verdict Stamp" };
      case "backtrace":
      default:
        return { badge: "Detective Conan: Case Board" };
    }
  };

  const theme = getThemeMeta(project.id);
  const bullets = project.bullets || { problem: null, built: null, learned: null };
  const bulletItems = [
    { label: "1. The Problem:", value: bullets.problem },
    { label: "2. What I Built:", value: bullets.built },
    { label: "3. What I Learned:", value: bullets.learned },
  ].filter(
    (item) =>
      isDev || (typeof item.value === "string" && item.value.trim().length > 0)
  );

  return (
    <article
      id={`sidequest-${project.id}`}
      data-world="sidequest"
      onMouseEnter={handleMouseEnter}
      className={`relative flex flex-col justify-between rounded-lg border border-line/70 bg-ink/65 p-4 sm:p-5 transition-colors duration-150 hover:border-line focus-within:border-rim/60 select-none ${className}`}
    >
      {/* Muted Corner Ticks */}
      <span
        className="pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-t border-l border-line"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -top-[1px] -right-[1px] h-2 w-2 border-t border-r border-line"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2 w-2 border-b border-l border-line"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2 w-2 border-b border-r border-line"
        aria-hidden="true"
      />

      {/* Card Header */}
      <div className="relative z-10 space-y-3">
        {/* Status & Secondary Label */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/50 pb-2.5">
          <span className="font-mono text-xs tracking-wider uppercase text-mist">
            [SIDE QUEST &bull; {project.title.toUpperCase()}]
          </span>

          <div className="flex items-center gap-2">
            {isExplicitlyInDesign ? (
              <span className="px-2 py-0.5 rounded border border-line bg-ink-2/70 text-rim font-mono text-xs uppercase tracking-wider">
                IN DESIGN
              </span>
            ) : hasLinks ? (
              <span className="px-2 py-0.5 rounded border border-line bg-ink-2/70 text-rim font-mono text-xs uppercase tracking-wider">
                ACTIVE
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded border border-line bg-ink-2/70 text-mist font-mono text-xs uppercase tracking-wider">
                DEV ONLY &bull; UNVERIFIED
              </span>
            )}

            {project.costume && (
              <span
                className="font-mono text-xs text-mist border border-line/70 bg-ink-2/50 px-1.5 py-0.5 rounded"
                title={`Biyoo prop: ${project.costume}`}
              >
                prop: {project.costume}
              </span>
            )}
          </div>
        </div>

        {/* Quest Title & Theme Note */}
        <div>
          <h3 className="font-display text-base sm:text-lg font-semibold tracking-tight text-feather">
            Quest: {project.title}
          </h3>
          <p className="font-mono text-xs text-mist mt-0.5">
            Theme: {theme.badge}
          </p>
        </div>

        {/* One-Liner Claim */}
        <div className="font-ui text-xs sm:text-[13px] text-feather/90 leading-relaxed">
          {renderField(project.plainLine ?? project.oneLiner)}
        </div>

        {/* Bullets: Problem, Built, Learned */}
        {bulletItems.length > 0 && (
          <div className="pt-2 space-y-2 border-t border-line/40 font-ui text-xs">
            {bulletItems.map((item) => (
              <div key={item.label} className="space-y-0.5">
                <span className="font-mono text-rim uppercase text-xs tracking-wider block font-semibold">
                  {item.label}
                </span>
                <div className="text-mist pl-2 border-l border-line/50 leading-relaxed">
                  {renderField(item.value)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Proof Links & Honesty Label */}
      <div className="relative z-10 pt-3 mt-4 border-t border-line/50 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-3">
          {hasLinks ? (
            <ProjectActions project={project} variant="sidequest" />
          ) : (
            <span className="text-mist italic">[No Public Repo]</span>
          )}
        </div>

        <span className="text-xs text-mist">
          {isExplicitlyInDesign
            ? "Concept in design • not yet implemented"
            : hasLinks
              ? "Verified proof attached"
              : "Awaiting source proof"}
        </span>
      </div>
    </article>
  );
}

export default SideQuestCard;
