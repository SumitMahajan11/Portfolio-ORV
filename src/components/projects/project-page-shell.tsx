"use client";

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { Project } from "@/content/types";
import { SideQuestCard } from "@/components/side-quests/side-quest-card";
import { buttonClasses } from "@/components/ui/button";

const EdgeCloudWorld = dynamic(
  () => import("@/components/worlds/edge-cloud").then((m) => m.EdgeCloudWorld),
  { ssr: false }
);

const RaftWorld = dynamic(
  () => import("@/components/worlds/raft").then((m) => m.RaftWorld),
  { ssr: false }
);

const Z3World = dynamic(
  () => import("@/components/worlds/z3").then((m) => m.Z3World),
  { ssr: false }
);

export interface ProjectPageShellProps {
  project: Project;
}

export function ProjectPageShell({ project }: ProjectPageShellProps) {
  if (project.id === "edge-cloud") {
    return (
      <main
        id="main-content"
        className="relative bg-transparent text-feather overflow-x-hidden"
      >
        <EdgeCloudWorld />
      </main>
    );
  }

  if (project.id === "ratify") {
    return (
      <main
        id="main-content"
        className="relative bg-transparent text-feather overflow-x-hidden"
      >
        <RaftWorld />
      </main>
    );
  }

  if (project.id === "iac-verifier") {
    return (
      <main
        id="main-content"
        className="relative bg-transparent text-feather overflow-x-hidden"
      >
        <Z3World />
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="relative bg-transparent text-feather overflow-x-hidden"
    >
      <section
        id="side-quests"
        data-world={project.world}
        aria-labelledby="project-page-title"
        className="relative z-20 w-full min-h-[calc(100dvh-5rem)] py-16 sm:py-24 px-4 sm:px-6 bg-[radial-gradient(ellipse_at_bottom,_rgba(14,17,24,0.65)_0%,_rgba(7,8,11,0.55)_85%)] text-feather"
      >
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="flex items-center justify-between border-b border-line/60 pb-4 font-mono text-xs">
            <div className="flex items-center gap-2 text-mist/90">
              <span className="w-1.5 h-1.5 rounded-full bg-star/70" />
              <span className="uppercase tracking-widest">
                [SIDE_QUEST &bull; {project.title.toUpperCase()}]
              </span>
            </div>
            <Link
              href="/projects"
              className="text-star hover:text-feather underline underline-offset-4 decoration-star/40 hover:decoration-star transition-colors"
            >
              &larr; All Projects
            </Link>
          </div>

          <h1 id="project-page-title" className="sr-only">
            {project.title}
          </h1>

          <SideQuestCard project={project} />

          <div className="flex items-center justify-center pt-4">
            <Link
              href="/projects"
              className={buttonClasses(
                "secondary",
                "gap-2 px-5 py-2.5 text-xs tracking-wider uppercase"
              )}
            >
              &larr; Back to Projects
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default ProjectPageShell;
