import React from "react";
import Link from "next/link";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";

function ProjectGroup({
  title,
  items,
  gridClass,
}: {
  title: string;
  items: Project[];
  gridClass: string;
}) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="font-mono text-xs uppercase tracking-widest text-mist border-b border-line/60 pb-2">
        {title}
      </h3>
      <ul className={`grid grid-cols-1 ${gridClass} gap-3`}>
        {items.map((project) => {
          const isExternal = project.status === "smaller";
          const href = isExternal
            ? (project.links.repo ?? project.links.demo ?? `/projects/${project.id}`)
            : `/projects/${project.id}`;
          const cardClass =
            "group flex h-full min-w-0 flex-col justify-between gap-2 rounded-lg border border-line bg-ink/80 px-4 py-3.5 backdrop-blur-sm transition-colors hover:border-star/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-void";
          const cardContent = (
            <>
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-display text-base font-bold tracking-tight text-feather group-hover:text-star transition-colors break-words">
                    {project.title}
                  </span>
                  {project.inProgress && (
                    <span className="inline-block shrink-0 rounded border border-star/40 bg-star/10 px-1.5 py-0.5 font-mono text-xs leading-none text-star">
                      In progress
                    </span>
                  )}
                </div>
                <p className="font-ui text-xs sm:text-sm text-mist leading-snug break-words">
                  {project.plainLine ?? project.oneLiner}
                </p>
              </div>
              <span className="font-mono text-xs text-star group-hover:text-feather transition-colors">
                {isExternal ? <>Source &nearr;</> : <>Open &rarr;</>}
              </span>
            </>
          );

          return (
            <li key={project.id} className="min-w-0">
              {isExternal ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-biyoo-point
                  data-home-project={project.id}
                  data-external="true"
                  className={cardClass}
                >
                  {cardContent}
                </a>
              ) : (
                <Link
                  href={href}
                  data-biyoo-point
                  data-home-project={project.id}
                  className={cardClass}
                >
                  {cardContent}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ProjectsEntry() {
  const publishedProjects = projects.filter((p) => p.published);
  const mainProjects = publishedProjects.filter((p) => p.status === "flagship");
  const otherProjects = publishedProjects.filter((p) => p.status === "sidequest");
  const smallerProjects = publishedProjects.filter((p) => p.status === "smaller");

  return (
    <section
      id="projects"
      aria-labelledby="projects-entry-heading"
      className="relative z-20 w-full max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-28 lg:scroll-mt-24 bg-transparent space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-line/60 pb-4">
        <div className="space-y-1">
          <h2
            id="projects-entry-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-feather"
          >
            Projects
          </h2>
          <p className="font-ui text-sm text-mist">
            {publishedProjects.length} published projects, grouped by scope.
          </p>
        </div>

        <Link
          href="/projects"
          className="inline-flex min-h-[44px] sm:min-h-0 items-center font-mono text-xs text-star hover:text-feather underline underline-offset-4 decoration-star/50 hover:decoration-feather transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Full details &amp; proofs &rarr;
        </Link>
      </div>

      <div className="space-y-7">
        <ProjectGroup
          title="Main"
          items={mainProjects}
          gridClass="sm:grid-cols-2 lg:grid-cols-3"
        />
        <ProjectGroup
          title="Other"
          items={otherProjects}
          gridClass="sm:grid-cols-2 lg:grid-cols-3"
        />
        <ProjectGroup
          title="Smaller"
          items={smallerProjects}
          gridClass="sm:grid-cols-2"
        />
      </div>
    </section>
  );
}

export default ProjectsEntry;
