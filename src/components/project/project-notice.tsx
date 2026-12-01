import React from "react";

export type ProjectNoticeTone = "warn" | "info";

export interface ProjectNoticeProps {
  tone: ProjectNoticeTone;
  children: React.ReactNode;
  className?: string;
}

export function ProjectNotice({
  tone,
  children,
  className = "",
}: ProjectNoticeProps) {
  const toneClasses =
    tone === "warn"
      ? "border-[#F59E0B]/70 bg-[#1B130B]/95 text-[#F4F6FA]"
      : "border-[#5EE1E6]/50 bg-[#0B1720]/95 text-[#F4F6FA]";

  return (
    <div
      className={`w-full rounded-md border px-4 py-3 font-mono text-[13px] sm:text-sm leading-relaxed ${toneClasses} ${className}`}
    >
      {children}
    </div>
  );
}

export default ProjectNotice;
