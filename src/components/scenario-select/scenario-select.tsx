"use client";

import React, { useRef, useCallback, useState } from "react";
import Image from "next/image";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { renderField } from "@/components/ui/fill-badge";
import { SystemWindow } from "@/components/system-window";
import { ProjectActions } from "@/components/project";
import { WorldGlyph } from "./world-glyph";
import { useMode } from "@/lib/flags";
import { useScene, gsap } from "@/lib/motion";

export interface ScenarioSelectProps {
  className?: string;
}

/**
 * Helper to dispatch Biyoo reactions
 */
function triggerBiyooReaction(state: "curious" | "happy", line: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("biyoo:action", {
        detail: { state, line },
      })
    );
  }
}

/**
 * Flagship Scenario Card
 */
interface FlagshipCardProps {
  project: Project;
  onHover: () => void;
  onClick: () => void;
}

function FlagshipCard({ project, onHover, onClick }: FlagshipCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isReady = Boolean(project.worldReady);
  const summary = project.cardSummary;
  const limitIndex = summary?.limitIndex ?? 0;
  const scopeLimit = project.plainLimits?.[limitIndex] ?? project.limits[limitIndex];
  const primaryEvidence = summary?.evidence?.[0];
  const extraEvidence = summary?.evidence?.slice(1) ?? [];
  const morePanelId = `scenario-more-${project.id}`;

  const renderEvidenceItem = (
    item: NonNullable<typeof summary>["evidence"][number],
    key: number | string
  ) => {
    const linkedClaim =
      typeof item.claimIndex === "number"
        ? project.claims[item.claimIndex]
        : undefined;
    const bodyText =
      item.text ??
      linkedClaim?.plain ??
      linkedClaim?.text ??
      "";
    const href = item.link?.href ?? linkedClaim?.sourceUrl;
    const linkLabel = item.link?.label ?? linkedClaim?.source;
    const isExternal =
      item.link?.external ??
      (typeof href === "string" && href.startsWith("http"));

    const links = item.links
      ? item.links
      : href && linkLabel
        ? [{ label: linkLabel, href, external: isExternal }]
        : [];

    return (
      <div key={key} className="space-y-0.5 font-ui text-xs text-mist leading-relaxed">
        <span className="font-mono font-semibold text-feather">
          {item.kind}:
        </span>{" "}
        <span>{bodyText}</span>
        {links.map((lnk, linkIdx) => {
          const lnkExternal =
            lnk.external ?? lnk.href.startsWith("http");
          return (
            <React.Fragment key={linkIdx}>
              {" "}
              <a
                href={lnk.href}
                target={lnkExternal ? "_blank" : undefined}
                rel={lnkExternal ? "noopener noreferrer" : undefined}
                onClick={(e) => e.stopPropagation()}
                className="inline-block font-mono text-xs text-star hover:text-feather underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star rounded"
              >
                {lnk.label}
              </a>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      onClick();
    }
  };

  return (
    <div
      data-world={project.world}
      tabIndex={0}
      onMouseEnter={onHover}
      onFocus={onHover}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      className="scenario-card-item group relative flex flex-col justify-between border border-line bg-ink/90 p-5 sm:p-6 backdrop-blur-sm shadow-xl transition-all duration-200 hover:-translate-y-2 focus-visible:-translate-y-2 hover:border-[var(--world-primary,var(--star))] focus-visible:border-[var(--world-primary,var(--star))] cursor-pointer"
      role="article"
      aria-label={`Scenario: ${project.title}`}
    >
      {/* Corner ticks with world accent color */}
      <span
        className="pointer-events-none absolute -top-[1px] -left-[1px] h-2.5 w-2.5 border-t-2 border-l-2 border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -top-[1px] -right-[1px] h-2.5 w-2.5 border-t-2 border-r-2 border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2.5 w-2.5 border-b-2 border-l-2 border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2.5 w-2.5 border-b-2 border-r-2 border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />

      {/* Subtle scan-line overlay */}
      <div
        className="pointer-events-none absolute inset-0 system-window-scanlines opacity-40"
        aria-hidden="true"
      />

      {/* World glow (opacity-only hover) and original world glyph */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
        style={{ background: "radial-gradient(ellipse at 85% 0%, color-mix(in srgb, var(--world-primary, var(--star)) 20%, transparent), transparent 60%)" }}
        aria-hidden="true"
      />
      <WorldGlyph
        world={project.world}
        className="pointer-events-none absolute right-4 top-14 h-24 w-24 text-[var(--world-primary,var(--star))] opacity-15 transition-opacity duration-300 group-hover:opacity-40 sm:h-28 sm:w-28"
      />

      {/* Card Content */}
      <div className="relative z-10 space-y-4">
        {/* Scenario Status Label */}
        <div className="flex items-center justify-between border-b border-line/60 pb-2.5">
          <span className="font-mono text-xs sm:text-[13px] tracking-wider uppercase text-[var(--world-primary,var(--star))] font-semibold">
            [SCENARIO &bull; {project.world.toUpperCase()}]
          </span>
          <span className="h-2 w-2 rounded-full bg-[var(--world-accent,var(--star))] animate-pulse" />
        </div>

        {/* Title */}
        <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-feather group-hover:text-[var(--world-primary,var(--star))] transition-colors">
          {project.title}
        </h3>

        {/* Visual Proof Thumbnail */}
        {project.proofAsset && (
          <div className="relative overflow-hidden rounded border border-line/60 bg-ink-2/60 aspect-[16/9] group/thumb">
            <Image
              src={project.proofAsset.src}
              alt={project.proofAsset.alt}
              width={project.proofAsset.width}
              height={project.proofAsset.height}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover/thumb:scale-105"
            />
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2 text-xs font-mono text-mist flex items-center justify-between">
              <span className="truncate text-feather/90">{project.proofAsset.source}</span>
              <span className="text-xs text-[var(--world-primary,var(--star))] uppercase font-bold tracking-wider shrink-0 ml-1">Proof</span>
            </div>
          </div>
        )}

        {/* Default compact view: 1-2 sentence plain summary + one proof item with link */}
        <div className="space-y-3 text-left select-text">
          <p className="font-ui text-sm text-mist leading-relaxed">
            {renderField(project.plainLine ?? project.oneLiner)}
          </p>

          {primaryEvidence && (
            <div className="rounded border border-line/60 bg-ink-2/50 p-3">
              {renderEvidenceItem(primaryEvidence, "primary")}
            </div>
          )}

          {/* Expandable details: Problem, rest of What I built, Technology, rest of Evidence, Methodology, Limitation & Links */}
          {expanded && summary && (
            <div
              id={morePanelId}
              onClick={(e) => e.stopPropagation()}
              className="space-y-3.5 pt-3 border-t border-line/60 text-left select-text"
            >
              {/* 1. Problem */}
              <div className="space-y-1">
                <h4 className="font-mono text-xs uppercase tracking-wider text-[var(--world-primary,var(--star))] font-semibold">
                  Problem
                </h4>
                <p className="font-ui text-xs sm:text-[13px] text-feather/90 leading-relaxed">
                  {summary.problem}
                </p>
              </div>

              {/* 2. What I built */}
              <div className="space-y-1">
                <h4 className="font-mono text-xs uppercase tracking-wider text-[var(--world-primary,var(--star))] font-semibold">
                  What I built
                </h4>
                <p className="font-ui text-xs sm:text-[13px] text-mist leading-relaxed">
                  {summary.built}
                </p>
              </div>

              {/* 3. Technology */}
              <div className="space-y-1.5">
                <h4 className="font-mono text-xs uppercase tracking-wider text-[var(--world-primary,var(--star))] font-semibold">
                  Technology
                </h4>
                <ul className="flex flex-wrap gap-1.5" aria-label={`${project.title} technology`}>
                  {summary.technology.map((tech) => (
                    <li
                      key={tech}
                      className="font-mono text-xs px-2 py-0.5 rounded border border-line/80 bg-ink-2/70 text-feather/90"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>

              {/* 4. Rest of Evidence */}
              {(extraEvidence.length > 0 || summary.methodologyNote || scopeLimit) && (
                <div className="space-y-1.5">
                  <h4 className="font-mono text-xs uppercase tracking-wider text-[var(--world-primary,var(--star))] font-semibold">
                    More evidence
                  </h4>
                  {extraEvidence.length > 0 && (
                    <ul className="space-y-1.5">
                      {extraEvidence.map((item, idx) => (
                        <li key={idx}>{renderEvidenceItem(item, idx)}</li>
                      ))}
                    </ul>
                  )}

                  {summary.methodologyNote && (
                    <p className="font-ui text-xs text-mist/90 leading-relaxed pt-0.5">
                      <span className="font-mono font-semibold text-feather/90">
                        Methodology:
                      </span>{" "}
                      {summary.methodologyNote.text}{" "}
                      <a
                        href={summary.methodologyNote.href}
                        target={summary.methodologyNote.external ? "_blank" : undefined}
                        rel={summary.methodologyNote.external ? "noopener noreferrer" : undefined}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-block font-mono text-xs text-star hover:text-feather underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star rounded"
                      >
                        {summary.methodologyNote.linkLabel}
                      </a>
                    </p>
                  )}

                  {scopeLimit && (
                    <p className="font-ui text-xs text-mist/85 leading-relaxed border-l-2 border-line pl-2">
                      {scopeLimit}
                    </p>
                  )}
                </div>
              )}

              {/* 5. Source & extra links */}
              <div className="space-y-1.5 pt-2 border-t border-line/40">
                <h4 className="font-mono text-xs uppercase tracking-wider text-[var(--world-primary,var(--star))] font-semibold">
                  Links
                </h4>
                <ProjectActions project={project} variant="card" stopPropagation />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer: More toggle + Explore */}
      <div className="relative z-10 pt-4 mt-4 border-t border-line/60 flex flex-wrap items-center justify-between gap-3">
        {summary ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={morePanelId}
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((prev) => !prev);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded border border-line bg-ink-2/70 hover:border-star/60 text-feather hover:text-star font-mono text-xs tracking-wider uppercase inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
          >
            <span>{expanded ? "Less" : "More"}</span>
            <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
          </button>
        ) : (
          <ProjectActions project={project} variant="card" stopPropagation />
        )}

        {isReady ? (
          <a
            href={`#${project.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            className="min-h-[44px] min-w-[44px] px-4 py-2 rounded border border-[var(--world-primary,var(--star))] bg-[var(--world-primary,var(--star))]/10 text-[var(--world-primary,var(--star))] font-mono text-xs tracking-wider uppercase inline-flex items-center justify-center gap-1.5 transition-colors hover:bg-[var(--world-primary,var(--star))]/20 focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))]"
            aria-label={`Explore Scenario: ${project.title}`}
          >
            <span>Explore</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="min-h-[44px] min-w-[44px] px-4 py-2 rounded border border-line bg-ink-2/50 text-mist/50 font-mono text-xs tracking-wider uppercase inline-flex items-center justify-center cursor-not-allowed select-none"
          >
            Coming Soon
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Side Quest Card
 */
interface SideQuestCardProps {
  project: Project;
  onHover: () => void;
  onClick: () => void;
}

function SideQuestCard({ project, onHover, onClick }: SideQuestCardProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      onClick();
    }
  };

  return (
    <div
      data-world={project.world}
      tabIndex={0}
      onMouseEnter={onHover}
      onFocus={onHover}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      className="scenario-card-item group relative flex flex-col justify-between border border-line/80 bg-ink/70 p-4 rounded-sm backdrop-blur-xs shadow-md transition-all duration-200 hover:-translate-y-2 focus-visible:-translate-y-2 hover:border-[var(--world-primary,var(--mist))] focus-visible:border-[var(--world-primary,var(--mist))] cursor-pointer min-h-[44px] select-none"
      role="article"
      aria-label={`Side Quest: ${project.title}`}
    >
      {/* Corner indicator */}
      <span
        className="pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-t-2 border-l-2 border-[var(--world-primary,var(--mist))]"
        aria-hidden="true"
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs sm:text-[13px] tracking-wider uppercase text-[var(--world-primary,var(--mist))] font-medium">
              [SIDE QUEST]
            </span>
            {!project.published && (
              <span className="font-mono text-xs uppercase px-1.5 py-0.2 border border-amber-500/60 bg-amber-500/10 text-amber-400 rounded">
                DEV: UNPUBLISHED
              </span>
            )}
          </div>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--world-primary,var(--mist))]/60" />
        </div>

        <h4 className="font-display text-base font-semibold text-feather group-hover:text-[var(--world-primary,var(--star))] transition-colors">
          {project.title}
        </h4>

        <div className="font-ui text-xs text-mist leading-relaxed line-clamp-3">
          {renderField(project.plainLine ?? project.oneLiner)}
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-line/40 flex items-center justify-between text-xs sm:text-[13px] font-mono text-mist/80">
        <span>STATUS: LOGGED</span>
        <span className="group-hover:text-feather transition-colors">&rarr;</span>
      </div>
    </div>
  );
}

/**
 * ScenarioSelect Component:
 * Act 2 section rendering flagship Scenario cards and Side Quests row.
 *
 * Rules:
 * - Dynamic content resolution from src/content/projects.ts
 * - Render all 3 flagship cards (Edge-Cloud, Ratify, iac-verifier) in both Full and Light modes
 * - Light mode: no animation, final state shown immediately
 * - Full mode: staggered entrance via ScrollTrigger
 * - Card lifts on hover/focus (max 8px translateY)
 * - Biyoo reactions: "curious" on hover/focus, "happy" on click with "Good choice."
 * - Section heading in SystemWindow notification style
 * - Mobile responsive: 1 column on small screens, min 44px touch targets
 */
export function ScenarioSelect({ className = "" }: ScenarioSelectProps) {
  const containerRef = useRef<HTMLElement>(null);
  const { mode, reducedMotion } = useMode();

  const isProduction = process.env.NODE_ENV === "production";

  // Flagship projects: show all 3 flagship scenarios in both modes
  // Ready worlds show "Begin ->"; unready ones show disabled "Opens in Phase 2"
  const flagshipProjects = projects.filter((p) => p.status === "flagship");

  // Side quests: in production render only if published === true; in dev show all
  const sideQuestProjects = projects.filter((p) => {
    if (p.status !== "sidequest") return false;
    if (isProduction) {
      return Boolean(p.published);
    }
    return true;
  });

  // Hover and click callbacks
  const handleCardHover = useCallback(() => {
    triggerBiyooReaction("curious", "Ooh?");
  }, []);

  const handleCardClick = useCallback(() => {
    triggerBiyooReaction("happy", "Good choice.");
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("biyoo:sound", { detail: { sound: "chirp" } })
      );
    }
  }, []);

  // Entrance animation using useScene + ScrollTrigger
  useScene(
    () => {
      if (!containerRef.current) return;

      const cardElements = containerRef.current.querySelectorAll(".scenario-card-item");
      if (cardElements.length === 0) return;

      // In Light mode or Reduced Motion: strictly no animation, final state shown immediately
      if (mode === "light" || reducedMotion) {
        gsap.set(cardElements, { opacity: 1, y: 0, clearProps: "transform,opacity" });
        return;
      }

      // In Full mode: staggered entrance via ScrollTrigger
      // fromTo (explicit end state) so cards can never get stuck at opacity 0
      // when the scene re-runs after mode/hydration changes.
      gsap.fromTo(
        cardElements,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    },
    { scope: containerRef, dependencies: [reducedMotion, mode, flagshipProjects.length] }
  );

  return (
    <section
      ref={containerRef}
      id="scenario-select"
      className={`relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-32 sm:py-28 bg-transparent ${className}`}
      aria-labelledby="scenario-select-heading"
    >
      {/* Section Heading: ORV SystemWindow notification */}
      <div className="max-w-md mx-auto mb-12 sm:mb-16">
        <SystemWindow title="SYSTEM NOTIFICATION">
          <div className="text-center space-y-1.5 py-1">
            <h2
              id="scenario-select-heading"
              className="font-display text-lg sm:text-xl font-bold tracking-wider text-star uppercase"
            >
              Choose your Scenario.
            </h2>
            <p className="font-mono text-xs text-mist">
              Select an active branch to begin reading the story-portfolio.
            </p>
          </div>
        </SystemWindow>
      </div>

      {/* Flagship Scenarios Grid */}
      <div className="space-y-6 mb-16 sm:mb-20">
        <div className="flex items-center gap-3 border-b border-line pb-3">
          <span className="font-mono text-xs sm:text-[13px] text-star uppercase tracking-widest font-semibold">
            [MAIN_SCENARIOS]
          </span>
          <span className="h-px flex-1 bg-line/60" />
          <span className="font-mono text-xs sm:text-[13px] text-mist">
            {flagshipProjects.length} AVAILABLE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {flagshipProjects.map((project) => (
            <FlagshipCard
              key={project.id}
              project={project}
              onHover={handleCardHover}
              onClick={handleCardClick}
            />
          ))}
        </div>
      </div>

      {/* Side Quests Row */}
      {sideQuestProjects.length > 0 && (
        <div className="space-y-6 pt-6 border-t border-line/60">
          <div className="flex items-baseline justify-between gap-3 border-b border-line/40 pb-2">
            <div className="flex items-baseline gap-2.5">
              <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-feather">
                Other Projects
              </h3>
              <span className="font-mono text-xs text-mist uppercase tracking-widest">
                [SIDE_QUESTS]
              </span>
            </div>
            <span className="font-mono text-xs sm:text-[13px] text-mist/90">
              {sideQuestProjects.length} AVAILABLE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {sideQuestProjects.map((project) => (
              <SideQuestCard
                key={project.id}
                project={project}
                onHover={handleCardHover}
                onClick={handleCardClick}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default ScenarioSelect;
