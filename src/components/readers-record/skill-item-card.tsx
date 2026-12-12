"use client";

import React from "react";
import type { Skill } from "@/content/types";
import { projects } from "@/content/projects";

export interface SkillItemCardProps {
  skill: Skill;
  isSelected: boolean;
  onSelect: () => void;
}

/**
 * SkillItemCard Component:
 * ORV-styled inventory/skill slot item.
 * Strictly no levels, grades, bars, percentages, or rarity stars.
 */
export function SkillItemCard({
  skill,
  isSelected,
  onSelect,
}: SkillItemCardProps) {
  const proofProjects = skill.proofProjectIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const proofSummary =
    proofProjects.length > 0
      ? proofProjects.map((p) => p.title).join(", ")
      : skill.resumeProof?.label ?? "Resume";

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      aria-haspopup="dialog"
      aria-expanded={isSelected}
      className={`group relative min-w-0 flex flex-col justify-between p-4 sm:p-5 rounded border bg-ink/85 backdrop-blur-sm transition-colors duration-200 cursor-pointer select-none min-h-[124px] focus:outline-none focus-visible:ring-2 focus-visible:ring-star ${
        isSelected
          ? "border-star bg-ink-2 shadow-[0_0_16px_rgba(94,225,230,0.22)]"
          : "border-line/70 hover:border-star/60 hover:bg-ink-2/60"
      }`}
    >
      {/* Corner Ticks */}
      <span
        className={`pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-t border-l transition-colors ${
          isSelected ? "border-star" : "border-line/80 group-hover:border-star/60"
        }`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute -top-[1px] -right-[1px] h-2 w-2 border-t border-r transition-colors ${
          isSelected ? "border-star" : "border-line/80 group-hover:border-star/60"
        }`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute -bottom-[1px] -left-[1px] h-2 w-2 border-b border-l transition-colors ${
          isSelected ? "border-star" : "border-line/80 group-hover:border-star/60"
        }`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute -bottom-[1px] -right-[1px] h-2 w-2 border-b border-r transition-colors ${
          isSelected ? "border-star" : "border-line/80 group-hover:border-star/60"
        }`}
        aria-hidden="true"
      />

      {/* Item Slot Header */}
      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2 font-mono text-xs text-mist uppercase tracking-wider">
          <span className="truncate">[ITEM_RECORD]</span>
          <span className="text-star shrink-0">Inspect &rarr;</span>
        </div>

        <h4 className="font-mono text-sm sm:text-base font-bold text-feather group-hover:text-star transition-colors break-words">
          {skill.name}
        </h4>
      </div>

      {/* Quiet Evidence Tag & Linked Project / Resume Source */}
      <div className="pt-2.5 mt-3 border-t border-line/40 space-y-1 font-mono text-xs min-w-0">
        <div className="text-mist">{skill.evidenceTag}</div>
        <div className="text-star font-medium break-words leading-snug">
          {proofSummary}
        </div>
      </div>
    </div>
  );
}

export default SkillItemCard;
