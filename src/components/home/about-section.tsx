import React from "react";
import { about } from "@/content/about";

export function AboutSection() {
  const paragraphs = about.paragraphs.filter(
    (p): p is string => typeof p === "string" && p.trim().length > 0
  );

  if (paragraphs.length === 0) {
    return null;
  }

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative z-20 w-full py-16 sm:py-24 px-4 sm:px-6 scroll-mt-28 lg:scroll-mt-24 text-feather"
    >
      <div className="max-w-5xl mx-auto rounded-lg border border-line/70 bg-ink/80 p-6 sm:p-10 shadow-xl space-y-6">
        <div className="space-y-2 border-b border-line/60 pb-4">
          <span className="font-mono text-xs uppercase tracking-widest text-star">
            {about.title}
          </span>
          <h2
            id="about-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-feather"
          >
            About
          </h2>
        </div>

        <div className="space-y-4 font-ui text-sm sm:text-base text-feather/90 leading-relaxed">
          {paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
