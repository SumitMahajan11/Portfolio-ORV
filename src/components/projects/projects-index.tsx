import React from "react";
import Link from "next/link";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { WorldGlyph } from "@/components/scenario-select/world-glyph";
import { SystemWindow } from "@/components/system-window";
import { buttonClasses } from "@/components/ui/button";

function getOneProof(project: Project): string {
  if (project.cardSummary?.evidence?.length) {
    const first = project.cardSummary.evidence[0];
    if (first.text) return first.text;
    if (typeof first.claimIndex === "number") {
      const claim = project.claims[first.claimIndex];
      if (claim) return claim.plain ?? claim.text;
    }
  }
  if (project.claims.length > 0) {
    return project.claims[0].plain ?? project.claims[0].text;
  }
  if (project.id === "reelclaim" && project.limits[1]) {
    return project.limits[1];
  }
  return project.limits[0] ?? "";
}

function ProjectCard({ project }: { project: Project }) {
  const isFlagship = project.status === "flagship";
  const problem =
    project.cardSummary?.problem ?? project.bullets?.problem ?? "";
  const built =
    project.cardSummary?.built ?? project.bullets?.built ?? "";
  const proof = getOneProof(project);

  return (
    <Link
      href={`/projects/${project.id}`}
      data-world={project.world}
      className="project-card-polish group relative flex h-full min-w-0 flex-col justify-between border border-line bg-ink/90 p-5 sm:p-6 backdrop-blur-sm shadow-xl hover:border-[var(--world-primary,var(--star))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--world-primary,var(--star))] focus-visible:ring-offset-2 focus-visible:ring-offset-void rounded-lg"
    >
      {/* Corner ticks */}
      <span
        className="pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-t border-l border-line group-hover:border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -top-[1px] -right-[1px] h-2 w-2 border-t border-r border-line group-hover:border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2 w-2 border-b border-l border-line group-hover:border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2 w-2 border-b border-r border-line group-hover:border-[var(--world-primary,var(--star))]"
        aria-hidden="true"
      />

      <div className="space-y-4 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-feather group-hover:text-[var(--world-primary,var(--star))] transition-colors break-words">
              {project.title}
            </h3>
            {project.inProgress && (
              <span className="inline-block px-2 py-0.5 rounded border border-star/40 bg-star/10 text-star font-mono text-xs">
                In progress
              </span>
            )}
          </div>
          {isFlagship && (
            <WorldGlyph
              world={project.world}
              className="h-9 w-9 shrink-0 text-[var(--world-primary,var(--star))] opacity-80 group-hover:opacity-100 transition-opacity"
            />
          )}
        </div>

        <dl className="space-y-3 font-ui text-xs sm:text-sm leading-relaxed">
          {problem && (
            <div className="min-w-0">
              <dt className="font-mono text-xs text-rim font-semibold">
                The problem
              </dt>
              <dd className="text-mist mt-0.5 break-words">{problem}</dd>
            </div>
          )}
          {built && (
            <div className="min-w-0">
              <dt className="font-mono text-xs text-rim font-semibold">
                What I built
              </dt>
              <dd className="text-mist mt-0.5 break-words">{built}</dd>
            </div>
          )}
          {proof && (
            <div className="min-w-0">
              <dt className="font-mono text-xs text-[var(--world-primary,var(--star))] font-semibold">
                Proof
              </dt>
              <dd className="text-feather/90 mt-0.5 break-words">{proof}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-line/60 flex items-center justify-between font-mono text-xs">
        <span className="text-star group-hover:text-feather transition-colors">
          Open project &rarr;
        </span>
      </div>
    </Link>
  );
}

export function ProjectsIndex() {
  const isDev = process.env.NODE_ENV !== "production";
  const visible = projects.filter((p) => isDev || p.published);

  const mainProjects = visible.filter((p) => p.status === "flagship");
  const otherProjects = visible.filter((p) => p.status === "sidequest");
  const smallerProjects = visible.filter((p) => p.status === "smaller");

  return (
    <main
      id="main-content"
      className="relative bg-transparent text-feather overflow-x-hidden"
    >
      <section
        id="scenario-select"
        aria-labelledby="projects-heading"
        className="relative z-20 w-full max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-28 lg:scroll-mt-24 bg-transparent"
      >
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs text-mist hover:text-star underline underline-offset-4 decoration-line hover:decoration-star transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star rounded"
          >
            &larr; Back to Home
          </Link>
        </div>

        <div className="max-w-md mx-auto mb-12 sm:mb-16">
          <SystemWindow title="Projects">
            <div className="text-center space-y-1.5 py-1">
              <h1
                id="projects-heading"
                className="font-display text-lg sm:text-xl font-bold tracking-wider text-star uppercase"
              >
                Projects
              </h1>
              <p className="font-mono text-xs text-mist">
                Open a project for its full details and technical evidence.
              </p>
            </div>
          </SystemWindow>
        </div>

        {/* Group 1: Main */}
        <div className="space-y-6 mb-14 sm:mb-16">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-feather border-b border-line/60 pb-3">
            Main
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {mainProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>

        {/* Group 2: Other projects */}
        {otherProjects.length > 0 && (
          <div className="space-y-6 mb-14 sm:mb-16">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-feather border-b border-line/60 pb-3">
              Other projects
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {otherProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
        )}

        {/* Group 3: Smaller projects (one line + link each) */}
        {smallerProjects.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-feather border-b border-line/60 pb-3">
              Smaller projects
            </h2>
            <ul className="divide-y divide-line/60 rounded-lg border border-line bg-ink/85 overflow-hidden">
              {smallerProjects.map((project) => {
                const href = project.links.repo ?? project.links.demo;
                return (
                  <li
                    key={project.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 px-5 py-4 min-w-0"
                  >
                    <p className="font-ui text-sm text-mist leading-relaxed min-w-0 break-words">
                      <span className="font-semibold text-feather">
                        {project.title}
                      </span>
                      {project.plainLine ? ` — ${project.plainLine}` : ""}
                    </p>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-card-polish inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center font-mono text-xs text-star hover:text-feather underline underline-offset-4 decoration-star/50 hover:decoration-feather focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded whitespace-nowrap"
                      >
                        Source &nearr;
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-14 flex items-center justify-center">
          <Link
            href="/"
            className={buttonClasses(
              "secondary",
              "gap-2 px-5 py-2.5 text-xs tracking-wider uppercase"
            )}
          >
            &larr; Back to Home
          </Link>
        </div>
      </section>
    </main>
  );
}

export default ProjectsIndex;
