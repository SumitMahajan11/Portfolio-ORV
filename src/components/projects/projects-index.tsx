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

export function ProjectsIndex() {
  const isDev = process.env.NODE_ENV !== "production";
  const visibleProjects = projects.filter(
    (p) =>
      isDev ||
      (p.published &&
        (p.status === "flagship" || Boolean(p.links.repo || p.links.demo)))
  );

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
            className="inline-flex items-center gap-2 font-mono text-xs text-mist hover:text-star underline underline-offset-4 decoration-line hover:decoration-star transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star rounded"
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {visibleProjects.map((project) => {
            const isFlagship = project.status === "flagship";
            const problem =
              project.cardSummary?.problem ?? project.bullets?.problem ?? "";
            const built =
              project.cardSummary?.built ?? project.bullets?.built ?? "";
            const proof = getOneProof(project);

            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                data-world={project.world}
                className="group relative flex flex-col justify-between border border-line bg-ink/90 p-5 sm:p-6 backdrop-blur-sm shadow-xl transition-colors duration-200 hover:border-[var(--world-primary,var(--star))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--world-primary,var(--star))] rounded-lg"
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

                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-feather group-hover:text-[var(--world-primary,var(--star))] transition-colors">
                      {project.title}
                    </h2>
                    {isFlagship && (
                      <WorldGlyph
                        world={project.world}
                        className="h-9 w-9 shrink-0 text-[var(--world-primary,var(--star))] opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                    )}
                  </div>

                  <dl className="space-y-3 font-ui text-xs sm:text-sm leading-relaxed">
                    {problem && (
                      <div>
                        <dt className="font-mono text-xs text-rim font-semibold">
                          The problem
                        </dt>
                        <dd className="text-mist mt-0.5">{problem}</dd>
                      </div>
                    )}
                    {built && (
                      <div>
                        <dt className="font-mono text-xs text-rim font-semibold">
                          What I built
                        </dt>
                        <dd className="text-mist mt-0.5">{built}</dd>
                      </div>
                    )}
                    {proof && (
                      <div>
                        <dt className="font-mono text-xs text-[var(--world-primary,var(--star))] font-semibold">
                          Proof
                        </dt>
                        <dd className="text-feather/90 mt-0.5">{proof}</dd>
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
          })}
        </div>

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
