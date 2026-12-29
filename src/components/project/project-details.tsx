"use client";

import React, { useId, useState } from "react";
import type { Claim } from "@/content/types";
import { glossary } from "@/content/glossary";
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
      <ul className="space-y-2 font-mono text-xs sm:text-sm text-feather">
        {claims.map((claim, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
            <span className={`${bulletColorClass} font-bold`} aria-hidden="true">
              &bull;
            </span>
            <div className="space-y-0.5">
              <span>{claim.text}</span>
              {claim.plain && (
                <span className="block font-ui text-xs text-mist/90 leading-relaxed">
                  In plain words: {claim.plain}
                </span>
              )}
              {!sharedSource && (
                <span className="block text-xs text-mist/80">
                  [{claim.evidence}
                  {claim.source ? (
                    <>
                      {" \u00B7 source: "}
                      {claim.sourceUrl ? (
                        <a
                          href={claim.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2 hover:text-star transition-colors"
                        >
                          {claim.source}
                        </a>
                      ) : (
                        claim.source
                      )}
                    </>
                  ) : (
                    ""
                  )}
                  ]
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type ProjectDetailsTabKey =
  | "evidence"
  | "limitations"
  | "coverage"
  | "plain-words";

export interface ProjectDetailsProps {
  projectId: string;
  evidenceContent?: React.ReactNode;
  limitations?: string[];
  plainLimits?: string[];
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
  plainLimits,
  coverageContent,
  title = "Technical details",
  className = "",
  defaultOpen = false,
}: ProjectDetailsProps & { defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const baseId = useId();

  const limitEntries = limitations
    .map((limit, idx) => ({ limit, plain: plainLimits?.[idx] }))
    .filter((entry) => typeof entry.limit === "string" && entry.limit.trim().length > 0);

  const projectTerms = glossary.filter((entry) =>
    entry.projectIds.includes(projectId)
  );

  const tabs: TabDef[] = [];
  if (evidenceContent) {
    tabs.push({ key: "evidence", label: "Evidence", content: evidenceContent });
  }
  if (limitEntries.length > 0) {
    tabs.push({
      key: "limitations",
      label: "Limitations",
      content: (
        <ul className="space-y-2 font-mono text-xs sm:text-sm text-feather/90">
          {limitEntries.map(({ limit, plain }, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="text-[#EF4444] font-bold" aria-hidden="true">
                &bull;
              </span>
              <div className="space-y-0.5">
                <span>{limit}</span>
                {plain && plain.trim().length > 0 && (
                  <span className="block font-ui text-xs text-mist/90 leading-relaxed">
                    In plain words: {plain}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (coverageContent) {
    tabs.push({ key: "coverage", label: "Coverage", content: coverageContent });
  }
  if (projectTerms.length > 0) {
    tabs.push({
      key: "plain-words",
      label: "Plain words",
      content: (
        <dl className="space-y-3">
          {projectTerms.map((entry) => (
            <div
              key={entry.term}
              className="space-y-0.5 border-b border-line/40 pb-2.5 last:border-b-0 last:pb-0"
            >
              <dt className="font-mono text-xs sm:text-sm font-semibold text-feather">
                {entry.term}
              </dt>
              <dd className="font-ui text-xs sm:text-sm text-mist leading-relaxed">
                {entry.definition}
              </dd>
            </div>
          ))}
        </dl>
      ),
    });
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
            <span className="font-semibold">
              {isOpen ? "Hide technical details" : "Show technical details"}
            </span>
            <span className="text-[var(--world-primary,var(--star))] font-semibold shrink-0">
              {isOpen ? "\u25B4" : "\u25BE"}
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
