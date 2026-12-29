"use client";

import React from "react";
import type { Project } from "@/content/types";
import { renderField } from "@/components/ui/fill-badge";
import { ProjectActions, ProjectNotice } from "@/components/project";

export interface SideQuestCardProps {
  project: Project;
  className?: string;
}

/**
 * SideQuestCard Component:
 * Clean project card showing the problem, what I built, and one proof.
 * Limitations and technical notes live inside the collapsed technical details panel.
 */
export function SideQuestCard({ project, className = "" }: SideQuestCardProps) {
  const isDev = process.env.NODE_ENV !== "production";
  const hasLinks = Boolean(project.links.repo || project.links.demo);
  const shouldRender = isDev || project.published;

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

  const bullets = project.bullets || { problem: null, built: null, learned: null };
  const oneProof =
    project.claims[0]?.plain ??
    project.claims[0]?.text ??
    (project.id === "reelclaim" ? project.limits[1] : null);

  return (
    <article
      id={`sidequest-${project.id}`}
      data-world={project.world}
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

      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/50 pb-2.5">
          <h3 className="font-display text-base sm:text-lg font-semibold tracking-tight text-feather min-w-0 break-words">
            {project.title}
          </h3>
          {project.inProgress && (
            <span className="shrink-0 px-2 py-0.5 rounded border border-star/40 bg-star/10 text-star font-mono text-xs">
              In progress
            </span>
          )}
        </div>

        <div className="font-ui text-xs sm:text-sm text-feather/90 leading-relaxed">
          {renderField(project.plainLine ?? project.oneLiner)}
        </div>

        <dl className="pt-2 space-y-2 border-t border-line/40 font-ui text-xs sm:text-sm">
          {bullets.problem && (
            <div className="space-y-0.5">
              <dt className="font-mono text-rim text-xs font-semibold">
                The problem
              </dt>
              <dd className="text-mist pl-2 border-l border-line/50 leading-relaxed">
                {renderField(bullets.problem)}
              </dd>
            </div>
          )}

          {bullets.built && (
            <div className="space-y-0.5">
              <dt className="font-mono text-rim text-xs font-semibold">
                What I built
              </dt>
              <dd className="text-mist pl-2 border-l border-line/50 leading-relaxed">
                {renderField(bullets.built)}
              </dd>
            </div>
          )}

          {oneProof && (
            <div className="space-y-0.5">
              <dt className="font-mono text-star text-xs font-semibold">
                Proof
              </dt>
              <dd className="text-feather/90 pl-2 border-l border-star/40 leading-relaxed">
                {oneProof}
              </dd>
            </div>
          )}
        </dl>

        {project.limits.length > 0 && (
          <ProjectNotice tone="warn">
            <div className="space-y-1">
              <div className="font-bold text-[#FBBF24] flex items-center gap-2">
                <span aria-hidden="true">⚠</span>
                <span>Limitation</span>
              </div>
              <ul className="space-y-1 text-feather/90 list-disc pl-4">
                {project.limits.map((limit, idx) => (
                  <li key={idx}>{limit}</li>
                ))}
              </ul>
            </div>
          </ProjectNotice>
        )}
      </div>

      {hasLinks && (
        <div className="relative z-10 pt-3 mt-4 border-t border-line/50 flex flex-wrap items-center gap-3 text-xs font-mono">
          <ProjectActions project={project} variant="sidequest" />
        </div>
      )}
    </article>
  );
}

export default SideQuestCard;
