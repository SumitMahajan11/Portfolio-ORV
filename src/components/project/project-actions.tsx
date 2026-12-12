"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import type { Project } from "@/content/types";

export type ProjectActionsVariant = "world" | "card" | "sidequest" | "skip";

export interface ProjectActionsProps {
  project: Project;
  variant?: ProjectActionsVariant;
  className?: string;
  stopPropagation?: boolean;
}

interface ActionLinkItem {
  label: string;
  href: string;
  external?: boolean;
  download?: string;
  title?: string;
  scrollToId?: string;
}

function isNonEmpty(val: string | null | undefined): val is string {
  return typeof val === "string" && val.trim().length > 0;
}

function resolveProjectLinks(
  project: Project,
  variant: ProjectActionsVariant
): { primary: ActionLinkItem[]; more: ActionLinkItem[] } {
  const { links } = project;
  const primary: ActionLinkItem[] = [];
  const more: ActionLinkItem[] = [];

  if (project.id === "edge-cloud") {
    if (isNonEmpty(links.repo)) {
      primary.push({ label: "Source", href: links.repo, external: true });
    }
    if (isNonEmpty(links.benchmark)) {
      primary.push({ label: "Benchmark", href: links.benchmark, external: true });
    }
    if (isNonEmpty(links.demo)) {
      primary.push({
        label: "Live Demo",
        href: links.demo,
        external: true,
        title: "Free-tier demo; may be asleep",
      });
    }
    if (isNonEmpty(links.caseStudy)) {
      more.push({ label: "Case study", href: links.caseStudy, external: true });
    }
    if (isNonEmpty(links.architecture)) {
      more.push({ label: "Architecture", href: links.architecture, external: true });
    }
  } else if (project.id === "ratify") {
    if (isNonEmpty(links.repo)) {
      primary.push({ label: "Source", href: links.repo, external: true });
    }
    if (isNonEmpty(links.recording)) {
      const targetId = links.recording.startsWith("#")
        ? links.recording.slice(1)
        : undefined;
      primary.push({
        label: "Recording",
        href: variant === "skip" && targetId ? `/#${targetId}` : links.recording,
        external: false,
        scrollToId: variant === "skip" ? undefined : targetId,
      });
      more.push({
        label: "Download .cast",
        href: "/demo_recording.cast",
        download: "demo_recording.cast",
      });
    }
  } else if (project.id === "iac-verifier") {
    if (isNonEmpty(links.repo)) {
      primary.push({ label: "Source", href: links.repo, external: true });
    }
    if (isNonEmpty(links.proof)) {
      primary.push({ label: "Proof", href: links.proof, external: true });
    }
  } else {
    if (isNonEmpty(links.repo)) {
      primary.push({ label: "Source", href: links.repo, external: true });
    }
    if (isNonEmpty(links.demo)) {
      primary.push({ label: "Demo", href: links.demo, external: true });
    }
    if (isNonEmpty(links.proof)) {
      primary.push({ label: "Proof", href: links.proof, external: true });
    }
    if (isNonEmpty(links.benchmark)) {
      more.push({ label: "Benchmark", href: links.benchmark, external: true });
    }
    if (isNonEmpty(links.caseStudy)) {
      more.push({ label: "Case study", href: links.caseStudy, external: true });
    }
    if (isNonEmpty(links.architecture)) {
      more.push({ label: "Architecture", href: links.architecture, external: true });
    }
  }

  return {
    primary: primary.slice(0, 3),
    more,
  };
}

export function ProjectActions({
  project,
  variant = "world",
  className = "",
  stopPropagation = false,
}: ProjectActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const { primary, more } = resolveProjectLinks(project, variant);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  if (primary.length === 0 && more.length === 0) {
    return null;
  }

  const focusItem = (idx: number) => {
    const count = more.length;
    if (count === 0) return;
    const wrapped = ((idx % count) + count) % count;
    itemRefs.current[wrapped]?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (stopPropagation) e.stopPropagation();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setMenuOpen(true);
      requestAnimationFrame(() => focusItem(0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setMenuOpen(true);
      requestAnimationFrame(() => focusItem(more.length - 1));
    } else if (e.key === "Escape" && menuOpen) {
      e.preventDefault();
      setMenuOpen(false);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLAnchorElement>, idx: number) => {
    if (stopPropagation) e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      setMenuOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      focusItem(idx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusItem(idx - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusItem(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusItem(more.length - 1);
    }
  };

  const handleContainerBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (
      menuOpen &&
      e.relatedTarget &&
      containerRef.current &&
      !containerRef.current.contains(e.relatedTarget as Node)
    ) {
      setMenuOpen(false);
    }
  };

  const isCompact = variant === "card" || variant === "sidequest";
  const primaryClass =
    variant === "world"
      ? "inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded border border-line bg-ink-2/70 text-xs sm:text-[13px] font-mono text-feather hover:border-[var(--world-primary,var(--star))] hover:text-[var(--world-primary,var(--star))] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))]"
      : variant === "skip"
      ? "inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] rounded border border-line bg-ink-2/60 text-xs sm:text-[13px] font-mono font-semibold text-star hover:border-star hover:text-feather transition-colors focus:outline-none focus:ring-2 focus:ring-star"
      : variant === "sidequest"
      ? "inline-flex items-center gap-1 font-mono text-xs text-rim hover:text-feather underline underline-offset-4 transition-colors focus:outline-none focus:ring-2 focus:ring-rim rounded px-1 py-0.5"
      : "inline-flex items-center gap-1 font-mono text-xs sm:text-[13px] text-[var(--world-primary,var(--star))] hover:text-feather underline underline-offset-4 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))] rounded px-1 py-0.5";

  const triggerClass =
    variant === "world"
      ? "inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] rounded border border-line bg-ink-2/70 text-xs sm:text-[13px] font-mono text-mist hover:border-[var(--world-primary,var(--star))] hover:text-feather transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))] cursor-pointer"
      : variant === "skip"
      ? "inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] rounded border border-line bg-ink-2/60 text-xs sm:text-[13px] font-mono text-mist hover:border-star hover:text-feather transition-colors focus:outline-none focus:ring-2 focus:ring-star cursor-pointer"
      : "inline-flex items-center gap-1 font-mono text-xs sm:text-[13px] text-mist hover:text-feather border border-line/80 bg-ink-2/60 rounded px-2 py-1 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))] cursor-pointer";

  return (
    <div
      ref={containerRef}
      data-project-actions={project.id}
      onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
      onKeyDown={stopPropagation ? (e) => e.stopPropagation() : undefined}
      onBlur={handleContainerBlur}
      className={`relative flex flex-wrap items-center ${isCompact ? "gap-2.5" : "gap-3"} ${className}`}
    >
      {primary.map((item) => {
        const suffix = item.download ? " ↗" : item.scrollToId ? " ↓" : item.external ? " ↗" : "";
        return (
          <a
            key={item.label}
            data-primary-action="true"
            href={item.href}
            title={item.title}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noopener noreferrer" : undefined}
            download={item.download}
            onClick={(e) => {
              if (stopPropagation) e.stopPropagation();
              if (item.scrollToId) {
                const el = document.getElementById(item.scrollToId);
                if (el) {
                  e.preventDefault();
                  el.scrollIntoView({ behavior: "smooth" });
                }
              }
            }}
            className={primaryClass}
          >
            <span>{item.label}</span>
            {suffix && <span aria-hidden="true">{suffix.trim()}</span>}
          </a>
        );
      })}

      {more.length > 0 && (
        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            data-more-trigger="true"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={(e) => {
              if (stopPropagation) e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            onKeyDown={handleTriggerKeyDown}
            className={triggerClass}
          >
            <span>More &#9662;</span>
          </button>

          {menuOpen && (
            <div
              id={menuId}
              role="menu"
              aria-label={`More links for ${project.title}`}
              className="absolute left-0 bottom-full mb-1.5 z-40 min-w-[168px] rounded border border-line bg-ink shadow-2xl py-1 flex flex-col"
            >
              {more.map((item, idx) => (
                <a
                  key={item.label}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  role="menuitem"
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  download={item.download}
                  onClick={(e) => {
                    if (stopPropagation) e.stopPropagation();
                    setMenuOpen(false);
                  }}
                  onKeyDown={(e) => handleMenuKeyDown(e, idx)}
                  className="px-3 py-2 text-xs font-mono text-feather hover:bg-ink-2 hover:text-[var(--world-primary,var(--star))] focus:bg-ink-2 focus:text-[var(--world-primary,var(--star))] focus:outline-none flex items-center justify-between gap-2 whitespace-nowrap"
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="text-mist">
                    ↗
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProjectActions;
