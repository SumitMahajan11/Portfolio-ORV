import React from "react";
import Link from "next/link";
import { projects } from "@/content/projects";
import { buttonClasses } from "@/components/ui/button";

export function ProjectsEntry() {
  const publishedProjects = projects.filter(
    (p) =>
      p.published &&
      (p.status === "flagship" || Boolean(p.links.repo || p.links.demo))
  );
  const flagshipCount = publishedProjects.filter(
    (p) => p.status === "flagship"
  ).length;
  const otherCount = publishedProjects.length - flagshipCount;

  return (
    <section
      id="projects"
      aria-labelledby="projects-entry-heading"
      className="relative z-20 w-full max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-28 lg:scroll-mt-24 bg-transparent"
    >
      <div className="rounded-lg border border-line bg-ink/80 p-6 sm:p-8 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h2
            id="projects-entry-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-feather"
          >
            Projects
          </h2>
          <p className="font-ui text-sm sm:text-base text-mist leading-relaxed">
            {flagshipCount} flagship worlds and {otherCount} other projects, each on its own page with source code, proofs, and limitations.
          </p>
        </div>

        <Link
          href="/projects"
          data-biyoo-point
          className={buttonClasses(
            "primary",
            "px-5 py-2.5 text-sm tracking-wide whitespace-nowrap self-start sm:self-center"
          )}
        >
          View Projects &rarr;
        </Link>
      </div>
    </section>
  );
}

export default ProjectsEntry;
