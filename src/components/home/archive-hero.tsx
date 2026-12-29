import React from "react";
import Link from "next/link";
import { heroProof } from "@/content/hero-proof";
import { identity } from "@/content/identity";
import { WorldGlyph } from "@/components/scenario-select/world-glyph";
import { HeroBeam } from "./hero-beam";

export interface ArchiveHeroProps {
  className?: string;
}

/**
 * ArchiveHero Component
 *
 * Implements hero-H1 specification:
 * - Server-rendered, un-pinned, un-scrubbed hero occupying full viewport (100dvh)
 * - Transparent background allowing LivingWall compositor to show through
 * - No intro sweep or entrance animation; visible in server HTML at full opacity
 * - Heading: <h1>SUMIT MAHAJAN</h1> (primary page heading & LCP target)
 * - Tagline: "I build systems and show the proof."
 * - Facts line backed strictly by identity.ts and docs/03
 * - Two CTA buttons linking to existing sections (#scenario-select, #readers-record)
 * - CSS-only, reduced-motion safe scroll cue
 * - Companion Biyoo mounted as persistent global companion in layout
 */
export function ArchiveHero({ className = "" }: ArchiveHeroProps) {
  const resumeHref = identity.contact.resumePdf || "/resume/Sumit-Mahajan-Backend.pdf";

  return (
    <section
      id="hero-scene"
      aria-label="Sumit Mahajan Portfolio Archive"
      className={`relative w-full min-h-[100dvh] sm:min-h-[calc(100dvh-4.25rem)] flex flex-col justify-between items-center text-center px-4 pt-6 pb-28 sm:py-6 lg:py-8 bg-transparent select-none z-10 ${className}`}
    >
      {/* Top spacer for vertical balance below header */}
      <div className="hidden sm:block w-full h-2 pointer-events-none" aria-hidden="true" />

      {/* Main Hero Header & Narrative Proof Block */}
      <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center justify-center mt-0 mb-auto sm:my-auto px-1 sm:px-2">
        {/* Soft vignette behind the text keeps the name legible over the wall */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[70%] w-[min(90vw,64rem)] -translate-x-1/2 -translate-y-1/2"
          style={{ background: "radial-gradient(ellipse at center, rgba(7,8,11,0.6) 0%, rgba(7,8,11,0) 70%)" }}
          aria-hidden="true"
        />

        {/* Supporting eyebrow: visually secondary to the plain role line */}
        <p className="font-mono text-xs sm:text-sm tracking-[0.14em] uppercase text-mist mb-1.5 sm:mb-3 select-text">
          I build systems and show the proof.
        </p>

        <h1 className="hero-name-glow font-display font-bold text-[24px] min-[360px]:text-[30px] leading-[1.08] sm:leading-none sm:text-6xl md:text-7xl lg:text-8xl tracking-[0.08em] min-[360px]:tracking-[0.12em] text-feather uppercase select-text">
          {identity.name.toUpperCase()}
        </h1>

        {/* Static rule under the name; HeroBeam adds travelling light in Full mode */}
        <div className="relative mt-2 sm:mt-3.5 h-px w-48 sm:w-80 overflow-hidden bg-gradient-to-r from-transparent via-star/50 to-transparent" aria-hidden="true">
          <HeroBeam />
        </div>

        <p className="font-ui text-base sm:text-xl md:text-2xl text-feather mt-2 sm:mt-3.5 max-w-2xl mx-auto leading-snug sm:leading-relaxed font-normal select-text">
          CSE student building backend, distributed systems, and cloud-security projects.
        </p>

        <p className="font-mono text-xs sm:text-sm text-star/95 mt-1.5 sm:mt-2.5 max-w-2xl mx-auto tracking-wide leading-snug sm:leading-relaxed select-text">
          Open to 2027 software engineering internships
        </p>

        <p className="font-mono text-xs sm:text-sm text-mist mt-1 sm:mt-1.5 max-w-2xl mx-auto tracking-wide leading-snug sm:leading-relaxed select-text">
          {identity.city}, India &middot; {identity.institution} &middot; Expected graduation: {identity.graduation}
        </p>

        {/* Action CTAs: >= 44px touch targets, visible focus rings, logical tab order */}
        <div className="flex flex-row flex-wrap items-center justify-center gap-1 sm:gap-3.5 mt-2.5 sm:mt-4 w-full max-w-xl mx-auto">
          <Link
            href="#scenario-select"
            data-biyoo-point
            className="min-h-[44px] h-[44px] inline-flex items-center justify-center px-1.5 min-[390px]:px-3 sm:px-5 py-2 rounded-lg bg-star text-ink font-mono font-medium text-xs sm:text-sm tracking-tight sm:tracking-wide whitespace-nowrap transition-colors hover:bg-star/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-void shadow-lg"
          >
            View Projects
          </Link>

          <a
            href={resumeHref}
            download="Sumit-Mahajan-Backend.pdf"
            className="min-h-[44px] h-[44px] inline-flex items-center justify-center px-1.5 min-[390px]:px-3 sm:px-5 py-2 rounded-lg border border-star/50 bg-ink/85 text-star font-mono font-medium text-xs sm:text-sm tracking-tight sm:tracking-wide whitespace-nowrap transition-colors hover:border-star hover:bg-star/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-void shadow-lg"
          >
            Download Resume
          </a>

          <Link
            href="#contact"
            className="min-h-[44px] h-[44px] inline-flex items-center justify-center px-1.5 min-[390px]:px-3 sm:px-5 py-2 rounded-lg border border-line bg-ink/80 text-feather font-mono font-medium text-xs sm:text-sm tracking-tight sm:tracking-wide whitespace-nowrap transition-colors hover:border-star hover:text-star focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-void shadow-lg"
          >
            Contact Me
          </Link>
        </div>

        {/* Proof strip: three verified figures, each pointing at its project */}
        <ul className="mt-2.5 sm:mt-5 grid w-full max-w-3xl grid-cols-1 gap-1.5 sm:gap-2 md:mt-5 md:gap-3 md:grid-cols-3 select-none" aria-label="Verified proof">
          {heroProof.map((card) => (
            <li
              key={card.world}
              data-world={card.world}
              className="group relative flex flex-col justify-between border border-line bg-ink/75 text-left backdrop-blur-sm transition-transform duration-200 hover:-translate-y-1 focus-within:-translate-y-1"
            >
              <span className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <span className="absolute inset-x-0 top-0 h-px bg-[var(--world-primary)]" />
                <span
                  className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
                  style={{ background: "radial-gradient(ellipse at 20% 0%, color-mix(in srgb, var(--world-primary) 22%, transparent), transparent 65%)" }}
                />
                <WorldGlyph
                  world={card.world}
                  className="absolute -bottom-4 -right-4 hidden h-20 w-20 text-[var(--world-primary)] opacity-15 md:block transition-opacity duration-300 group-hover:opacity-35"
                />
              </span>
              <Link
                href="#scenario-select"
                data-biyoo-point
                className="relative block px-3 pt-1.5 pb-0 md:px-4 md:pt-4 md:pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--world-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded-sm"
              >
                <span className="relative flex items-baseline justify-between gap-2 md:block">
                  <span className="block font-mono text-xs md:text-[13px] uppercase tracking-wider md:tracking-widest text-[var(--world-primary)] leading-tight">
                    {card.label}
                  </span>
                  <span className="block font-display text-[13px] sm:text-lg font-bold text-feather md:mt-2 md:text-2xl leading-tight text-right md:text-left">
                    {card.metric}
                  </span>
                </span>
                <span className="relative mt-1 hidden max-w-[13rem] font-ui text-xs sm:text-[13px] leading-snug text-mist md:block">
                  {card.detail}
                </span>
              </Link>
              {card.link && card.linkLabel && (
                <div className="relative px-3 pb-1 pt-0 md:px-4 md:pb-4 md:pt-0">
                  {card.link.startsWith("#") ? (
                    <Link
                      href={card.link}
                      aria-label={`${card.project}: ${card.linkLabel}`}
                      className="inline-flex w-fit items-center gap-1 sm:py-0.5 font-mono text-xs sm:text-[13px] text-star hover:text-feather underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded-sm"
                    >
                      {card.linkLabel}
                    </Link>
                  ) : (
                    <a
                      href={card.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${card.project}: ${card.linkLabel}`}
                      className="inline-flex w-fit items-center gap-1 sm:py-0.5 font-mono text-xs sm:text-[13px] text-star hover:text-feather underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded-sm"
                    >
                      {card.linkLabel}
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* CSS-only Scroll Cue: Reduced-Motion Safe */}
      <div
        className="hidden sm:flex pb-2 flex-col items-center justify-center gap-1.5 select-none pointer-events-none"
        aria-hidden="true"
      >
        <span className="font-mono text-xs sm:text-[13px] uppercase tracking-widest text-mist">
          SCROLL
        </span>
        <svg
          className="w-4 h-4 text-mist animate-bounce motion-reduce:animate-none"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </div>
    </section>
  );
}

export default ArchiveHero;

