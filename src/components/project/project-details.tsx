"use client";

import React, { useId, useState } from "react";
import type { Claim } from "@/content/types";
import { SystemWindow } from "@/components/system-window";

export interface ClaimsListProps {
  claims: Claim[];
  bulletColorClass?: string;
}

export function ClaimsList({
  claims,
  bulletColorClass = "text-star",
}: ClaimsListProps) {
  if (!claims || claims.length === 0) {
    return null;
  }

  const allVerified = claims.every((c) => c.evidence === "verified");
  const uniqueSources = Array.from(
    new Set(
      claims
        .map((c) => c.source)
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    )
  );
  const sharedSource =
    allVerified && uniqueSources.length === 1 ? uniqueSources[0] : null;

  return (
    <div className="space-y-2.5">
      {sharedSource && (
        <p className="font-mono text-xs text-star uppercase tracking-wider font-semibold">
          Verified &middot; source: {sharedSource}
        </p>
      )}
      <ul className="space-y-2 font-mono text-xs sm:text-[13px] text-feather">
        {claims.map((claim, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
            <span className={`${bulletColorClass} font-bold`} aria-hidden="true">
              &bull;
            </span>
            <div className="space-y-0.5">
              <span>{claim.text}</span>
              {!sharedSource && (
                <span className="block text-xs text-mist/80">
                  [{claim.evidence}
                  {claim.source ? ` \u00B7 source: ${claim.source}` : ""}]
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type ProjectDetailsTabKey = "evidence" | "limitations" | "coverage";

export interface ProjectDetailsProps {
  projectId: string;
  evidenceContent?: React.ReactNode;
  limitations?: string[];
  coverageContent?: React.ReactNode;
  title?: string;
  className?: string;
}

interface TabDef {
  key: ProjectDetailsTabKey;
  label: string;
  content: React.ReactNode;
}

export function ProjectDetails({
  projectId,
  evidenceContent,
  limitations = [],
  coverageContent,
  title = "[READER'S RECORD]",
  className = "",
}: ProjectDetailsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const baseId = useId();

  const nonEmptyLimits = limitations.filter(
    (l) => typeof l === "string" && l.trim().length > 0
  );

  const tabs: TabDef[] = [];
  if (evidenceContent) {
    tabs.push({ key: "evidence", label: "Evidence", content: evidenceContent });
  }
  if (nonEmptyLimits.length > 0) {
    tabs.push({
      key: "limitations",
      label: "Limitations",
      content: (
        <ul className="space-y-2 font-mono text-xs sm:text-[13px] text-feather/90">
          {nonEmptyLimits.map((limit, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="text-[#EF4444] font-bold" aria-hidden="true">
                &bull;
              </span>
              <span>{limit}</span>
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (coverageContent) {
    tabs.push({ key: "coverage", label: "Coverage", content: coverageContent });
  }

  const [selectedTab, setSelectedTab] = useState<ProjectDetailsTabKey>(
    tabs[0]?.key ?? "evidence"
  );

  if (tabs.length === 0) {
    return null;
  }

  const activeTab = tabs.find((t) => t.key === selectedTab) ?? tabs[0];
  const bodyId = `${baseId}-details-body`;

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = tabs[(idx + 1) % tabs.length];
      setSelectedTab(next.key);
      document.getElementById(`${baseId}-tab-${next.key}`)?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
      setSelectedTab(prev.key);
      document.getElementById(`${baseId}-tab-${prev.key}`)?.focus();
    }
  };

  return (
    <div
      data-project-details={projectId}
      className={`w-full ${className}`}
    >
      <SystemWindow title={title}>
        <div className="space-y-4">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={bodyId}
            onClick={() => setIsOpen((prev) => !prev)}
            className="w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded border border-line/80 bg-ink-2/60 hover:border-[var(--world-primary,var(--star))] text-xs font-mono text-feather transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))] cursor-pointer"
          >
            <span className="uppercase tracking-wider font-semibold">
              {tabs.map((t) => t.label).join(" \u00B7 ")}
            </span>
            <span className="text-[var(--world-primary,var(--star))] font-semibold shrink-0">
              {isOpen ? "Hide \u25B4" : "Expand \u25BE"}
            </span>
          </button>

          {isOpen && (
            <div id={bodyId} className="space-y-4 pt-1">
              <div
                role="tablist"
                aria-label={`Details sections for ${projectId}`}
                className="flex flex-wrap gap-2 border-b border-line/60 pb-3"
              >
                {tabs.map((tab, idx) => {
                  const selected = tab.key === activeTab.key;
                  return (
                    <button
                      key={tab.key}
                      id={`${baseId}-tab-${tab.key}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`${baseId}-panel-${tab.key}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setSelectedTab(tab.key)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`min-h-[44px] px-3.5 py-2 rounded border font-mono text-xs uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--world-primary,var(--star))] cursor-pointer ${
                        selected
                          ? "border-[var(--world-primary,var(--star))] bg-[var(--world-primary,var(--star))]/15 text-[var(--world-primary,var(--star))] font-semibold"
                          : "border-line bg-ink-2/40 text-mist hover:text-feather"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div
                id={`${baseId}-panel-${activeTab.key}`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-${activeTab.key}`}
                className="space-y-4"
              >
                {activeTab.content}
              </div>
            </div>
          )}
        </div>
      </SystemWindow>
    </div>
  );
}

export default ProjectDetails;
