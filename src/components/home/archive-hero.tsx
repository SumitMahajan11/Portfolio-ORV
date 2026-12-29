import React from "react";
import Link from "next/link";
import { heroProof } from "@/content/hero-proof";
import { identity } from "@/content/identity";
import { projects } from "@/content/projects";
import { buttonClasses } from "@/components/ui/button";

export interface ArchiveHeroProps {
  className?: string;
}

/**
 * ArchiveHero Component
 *
 * Editorial-technical dossier layout over the untouched Living Wall:
 * - Server-rendered, un-pinned, full opacity in SSR HTML (protects LCP)
 * - Transparent background with soft directional left scrim so the Living Wall breathes
 * - Asymmetric 2-column ledger on desktop, left-aligned stack on mobile
 * - CSS transitions only (no GSAP parallax/exit fade, no bounce/beam chrome)
 * - One primary CTA (View Projects), secondary (Download Resume), text link (Contact Me)
 * - Proof ledger backed directly by src/content/hero-proof.ts with real links
 */
export function ArchiveHero({ className = "" }: ArchiveHeroProps) {
  const resumeHref = identity.contact.resumePdf || "/resume/Sumit-Mahajan-Backend.pdf";

  return (
    <section
      id="hero-scene"
      aria-label="Sumit Mahajan Portfolio Archive"
      className={`relative z-10 w-full min-h-[calc(100dvh-5.25rem)] lg:min-h-[calc(100dvh-4rem)] flex items-center bg-transparent select-none ${className}`}
    >
      {/* Lighter directional scrim: keeps text AA-legible on the left while letting the Living Wall breathe */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(100deg, rgba(7,8,11,0.68) 0%, rgba(7,8,11,0.42) 48%, rgba(7,8,11,0.14) 100%)",
        }}
        aria-hidden="true"
      />

      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 pt-6 pb-28 sm:pt-12 sm:pb-24 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-center gap-7 lg:gap-0">
          {/* Left column: Identity, role, internship status, facts, actions */}
          <div className="lg:col-span-7 lg:pr-12 xl:pr-16 text-left">
            <h1 className="font-display font-bold text-[clamp(2.2rem,6.8vw,5.75rem)] leading-[0.95] tracking-[0.03em] text-feather select-text">
              {identity.name.toUpperCase()}
            </h1>

            <p className="mt-3.5 sm:mt-5 font-ui text-lg sm:text-xl font-semibold text-feather leading-[1.35] max-w-[44ch] select-text">
              I build systems and show the proof.
            </p>

            <p className="mt-2 font-ui text-base sm:text-lg text-mist leading-[1.5] max-w-[46ch] select-text">
              CSE student building backend, distributed systems, and cloud-security projects.
            </p>

            {/* Kept above the fold on both desktop and 375px mobile; dot aligns to first line when wrapped */}
            <p className="mt-3.5 inline-flex items-start gap-2.5 font-mono text-xs sm:text-sm text-star leading-[1.4] select-text">
              <span
                className="mt-[0.42em] h-1.5 w-1.5 shrink-0 rounded-full bg-star"
                aria-hidden="true"
              />
              Open to 2027 software engineering internships
            </p>

            {/* Natural-width factual dossier lines (no middle dots, no awkward column wrap) */}
            <dl className="mt-4 sm:mt-5 flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-1.5 border-t border-line pt-3.5 max-w-xl font-mono text-xs text-mist select-text">
              <div>
                <dt className="sr-only">Location</dt>
                <dd>{identity.city}, India</dd>
              </div>
              <div>
                <dt className="sr-only">Institution</dt>
                <dd>{identity.institution}</dd>
              </div>
              <div>
                <dt className="sr-only">Graduation</dt>
                <dd>Expected {identity.graduation}</dd>
              </div>
            </dl>

            {/* Action hierarchy: 1 primary button, 1 secondary button, 1 text link */}
            <div className="mt-5 sm:mt-7 flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:gap-4">
              <Link
                href="/projects"
                data-biyoo-point
                className={buttonClasses(
                  "primary",
                  "hero-cta-press px-5 py-2.5 text-sm tracking-wide whitespace-nowrap"
                )}
              >
                View Projects
              </Link>

              <a
                href={resumeHref}
                download="Sumit-Mahajan-Backend.pdf"
                className={buttonClasses(
                  "secondary",
                  "hero-cta-press px-3.5 sm:px-4 py-2.5 text-sm tracking-wide whitespace-nowrap"
                )}
              >
                Download Resume
              </a>

              <Link
                href="#contact"
                className="hero-cta-press inline-flex min-h-[44px] items-center px-1 font-mono text-sm text-mist hover:text-star underline underline-offset-4 decoration-line hover:decoration-star focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-void rounded whitespace-nowrap"
              >
                Contact Me
              </Link>
            </div>
          </div>

          {/* Right column: Quiet hairline proof ledger (symmetric inner padding, crisp contrast) */}
          <aside
            aria-label="Verified proof"
            className="lg:col-span-5 lg:border-l lg:border-line lg:pl-10 xl:pl-12 border-t border-line lg:border-t-0 pt-5 lg:pt-0 lg:pr-10 xl:pr-14"
          >
            <h2 className="font-mono text-xs text-mist pb-2.5 border-b border-line">
              Verified proof
            </h2>

            <ul className="divide-y divide-line border-b border-line">
              {heroProof.map((card) => {
                const matchedProject = projects.find(
                  (p) => p.world === card.world
                );
                const projectHref = matchedProject
                  ? `/projects/${matchedProject.id}`
                  : "/projects";

                return (
                <li
                  key={card.world}
                  data-world={card.world}
                  className="hero-proof-row group relative px-4 py-3.5 bg-ink/55 backdrop-blur-[2px]"
                >
                  <span
                    className="hero-proof-tick pointer-events-none absolute left-0 top-3.5 bottom-3.5 w-[2px] bg-[var(--world-primary)] opacity-90"
                    aria-hidden="true"
                  />

                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <Link
                      href={projectHref}
                      data-biyoo-point
                      className="font-ui text-sm font-semibold text-feather hover:text-star transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--world-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded"
                    >
                      {card.project}
                    </Link>
                    <span className="font-mono text-xs font-medium text-[var(--world-primary)]">
                      {card.metric}
                    </span>
                  </div>

                  <p className="mt-1 font-ui text-xs sm:text-sm text-mist leading-[1.45] max-w-[44ch] select-text">
                    {card.detail}
                  </p>

                  {card.link && card.linkLabel && (
                    <div className="mt-1.5">
                      {card.link.startsWith("/") || card.link.startsWith("#") ? (
                        <Link
                          href={card.link}
                          aria-label={`${card.project}: ${card.linkLabel}`}
                          className="hero-proof-link inline-flex min-h-[32px] items-center font-mono text-xs text-star hover:text-feather underline underline-offset-4 decoration-star/50 hover:decoration-feather focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded"
                        >
                          {card.linkLabel}
                        </Link>
                      ) : (
                        <a
                          href={card.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${card.project}: ${card.linkLabel}`}
                          className="hero-proof-link inline-flex min-h-[32px] items-center font-mono text-xs text-star hover:text-feather underline underline-offset-4 decoration-star/50 hover:decoration-feather focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded"
                        >
                          {card.linkLabel}
                        </a>
                      )}
                    </div>
                  )}
                </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default ArchiveHero;
