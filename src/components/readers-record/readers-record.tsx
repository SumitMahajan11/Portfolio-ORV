"use client";

import React, { useState } from "react";
import { skills, SKILL_CATEGORIES } from "@/content/skills";
import type { Skill } from "@/content/types";
import { SkillItemCard } from "./skill-item-card";
import { SkillSystemWindow } from "./skill-system-window";

export interface ReadersRecordProps {
  className?: string;
}

/**
 * ReadersRecord Component:
 * ORV-styled skills inventory: Reader's Record.
 *
 * Rules:
 * - Displays grouped skill items backed by linked repo or resume evidence
 * - Skills with neither proofProjectIds nor resumeProof are filtered out
 * - NO levels, grades, percentages, bars, stars, or rarity labels
 * - Hover / focus / tap opens an item-inspection SystemWindow
 * - Focus trap, keyboard accessible (Enter/Space opens, Escape closes)
 * - Evidence links trigger Biyoo "proud" reaction
 */
export function ReadersRecord({ className = "" }: ReadersRecordProps) {
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);

  const validSkills = skills.filter(
    (s) =>
      (s.proofProjectIds && s.proofProjectIds.length > 0) ||
      Boolean(s.resumeProof)
  );

  const groupedSkills = SKILL_CATEGORIES.map((category) => ({
    category,
    items: validSkills.filter((s) => s.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <section
      id="readers-record"
      className={`relative z-20 w-full pt-24 pb-32 sm:py-32 px-4 sm:px-6 bg-[radial-gradient(ellipse_at_top,_rgba(14,23,38,0.55)_0%,_rgba(7,8,11,0.55)_85%)] text-feather ${className}`}
      aria-labelledby="readers-record-title"
    >
      <div className="max-w-5xl mx-auto space-y-10 sm:space-y-14 min-w-0">
        {/* Section Header */}
        <div className="space-y-3 border-b border-line/60 pb-6 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-star font-mono text-xs">
            <span className="w-2 h-2 rounded-full bg-star animate-pulse" />
            <span className="uppercase tracking-widest">[ACT 3 &bull; READER&apos;S RECORD]</span>
          </div>

          <h2
            id="readers-record-title"
            className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-feather"
          >
            The Reader&apos;s Record (Skills)
          </h2>

          <p className="font-ui text-sm sm:text-base text-mist max-w-2xl leading-relaxed">
            Evidenced capabilities only — each item links directly to the repository or resume record where it is used. No arbitrary levels, bars, or percentages.
          </p>
        </div>

        {/* Grouped Skill Grids */}
        <div className="space-y-10 sm:space-y-12">
          {groupedSkills.map(({ category, items }) => {
            const headingId = `skills-group-${category
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")}`;
            return (
              <div key={category} className="space-y-4 min-w-0" aria-labelledby={headingId}>
                <div className="flex items-baseline justify-between gap-2 border-b border-line/40 pb-2">
                  <h3
                    id={headingId}
                    className="font-display text-lg sm:text-xl font-semibold tracking-tight text-feather"
                  >
                    {category}
                  </h3>
                  <span className="font-mono text-xs text-mist shrink-0">
                    {items.length} verified
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {items.map((skill) => (
                    <SkillItemCard
                      key={skill.name}
                      skill={skill}
                      isSelected={selectedSkill?.name === skill.name}
                      onSelect={() => setSelectedSkill(skill)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <p className="font-mono text-xs text-mist/90 leading-relaxed">
          Also on my resume: Django, Flask, C#, SQLite, Supabase (coursework / familiarity)
        </p>

        {/* Modal Item-Inspection SystemWindow */}
        {selectedSkill && (
          <SkillSystemWindow
            skill={selectedSkill}
            onClose={() => setSelectedSkill(null)}
          />
        )}

        {/* Return to Navigation Link */}
        <div className="flex items-center justify-center pt-6">
          <a
            href="#scenario-select"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded border border-star/40 bg-ink-2/60 hover:bg-ink text-star font-mono text-xs tracking-wider uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
          >
            &uarr; Back to Scenario Select
          </a>
        </div>
      </div>
    </section>
  );
}

export default ReadersRecord;
