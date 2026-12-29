"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import Image from "next/image";
import { projects, RATIFY_MODEL_SCOPE_NOTE } from "@/content/projects";
import type { Project } from "@/content/types";
import { renderField } from "@/components/ui/fill-badge";
import { SystemWindow } from "@/components/system-window";
import { ProjectActions, ProjectDetails, ProjectNotice, ClaimsList } from "@/components/project";
import { useMode } from "@/lib/flags";
import { RaftStaticDiagram } from "./raft-static-diagram";

// Lazy-load the interactive ninja visualizer (canvas/state machine)
const DynamicRaftVizCanvas = dynamic(
  () => import("./raft-viz-canvas").then((mod) => mod.RaftVizCanvas),
  {
    ssr: false,
    loading: () => <RaftStaticDiagram />,
  }
);

// Lazy-load the interactive consensus sandbox (desktop full-mode only)
const DynamicRaftSandbox = dynamic(
  () => import("./raft-sandbox").then((mod) => mod.RaftSandbox),
  {
    ssr: false,
    loading: () => (
      <div className="p-8 rounded border border-line bg-ink-2/60 text-center font-mono text-xs sm:text-[13px] text-mist animate-pulse">
        Loading interactive consensus sandbox...
      </div>
    ),
  }
);

// Lazy-load the asciinema terminal player (client-only, lazy, no autoplay, fits width)
const DynamicAsciinemaPlayer = dynamic(
  () => import("@/components/ui/asciinema-player").then((mod) => mod.AsciinemaPlayer),
  {
    ssr: false,
    loading: () => (
      <div className="p-8 rounded border border-line bg-ink-2/60 text-center font-mono text-xs sm:text-[13px] text-mist animate-pulse">
        Loading terminal session recording...
      </div>
    ),
  }
);

function subscribeMediaQuery(callback: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia("(min-width: 640px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getDesktopSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(min-width: 640px)").matches;
}

function getServerSnapshot() {
  return false;
}

export interface RaftWorldProps {
  className?: string;
}

/**
 * RaftWorld Component:
 * Flagship World: Ratify (Raft implementation) — Naruto: Hidden Leaf theme.
 *
 * Rules:
 * - Scoped via data-world="raft"
 * - Server-rendered text content for SEO & accessibility
 * - Dynamic client-only visualization with static fallback (5 captioned frames)
 * - Label: "illustrative visualization, not the Ratify code"
 * - Prominent limitation: "3-node, correctness project, not a performance benchmark."
 * - Proof panel copied verbatim from /docs/03
 * - Biyoo costume hook: leaf headband
 */
export function RaftWorld({ className = "" }: RaftWorldProps) {
  const { reducedMotion, mode } = useMode();
  const [scenarioCleared, setScenarioCleared] = useState(false);
  const isDesktop = useSyncExternalStore(subscribeMediaQuery, getDesktopSnapshot, getServerSnapshot);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [recordingOpen, setRecordingOpen] = useState(false);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#ratify-recording") {
        setRecordingOpen(true);
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  // Retrieve Ratify project data from content
  const project: Project = projects.find((p) => p.id === "ratify") || {
    id: "ratify",
    title: "Ratify",
    status: "flagship",
    world: "raft",
    oneLiner: "From-scratch Rust Raft implementation.",
    claims: [],
    limits: ["3-node, correctness project, not a performance benchmark."],
    links: {
      repo: "https://github.com/SumitMahajan11/Ratify",
      demo: "https://github.com/SumitMahajan11/Ratify/blob/main/artifacts/demo_recording.cast",
      benchmark: null,
      recording: "#ratify-recording",
    },
    proofAsset: {
      src: "/proofs/ratify-proof.webp",
      width: 2200,
      height: 1236,
      alt: "Ratify 3-node cluster test execution recording terminal frame",
      caption: "Terminal still frame showing cargo test output from the recording.",
      source: "local run",
    },
    costume: "leaf headband",
    worldReady: true,
    published: true,
  };

  const handleScenarioClear = () => {
    setScenarioCleared(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("biyoo:action", {
          detail: { state: "proud", line: "Biyoo!" },
        })
      );
    }
  };

  const isStaticMode = reducedMotion;

  return (
    <section
      id="ratify"
      data-world="raft"
      className={`relative z-20 w-full min-h-screen py-16 sm:py-24 px-4 sm:px-6 scroll-mt-28 lg:scroll-mt-24 bg-[radial-gradient(ellipse_at_top,_rgba(26,18,11,0.65)_0%,_rgba(7,8,11,0.55)_80%)] text-feather ${className}`}
      aria-labelledby="raft-world-title"
    >
      <div className="max-w-5xl mx-auto space-y-16 sm:space-y-24">
        {/* Navigation & Breadcrumb */}
        <div className="flex items-center justify-between border-b border-line/60 pb-4 font-mono text-xs sm:text-[13px]">
          <div className="flex items-center gap-2 text-[#F28C28]">
            <span className="w-2 h-2 rounded-full bg-[#F28C28] animate-pulse" />
            <span className="font-semibold">{project.title}</span>
          </div>
        </div>

        {/* Project Overview: Problem, What I built, One proof */}
        <div className="max-w-2xl mx-auto">
          <SystemWindow title="Project overview">
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <h2
                  id="raft-world-title"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-feather"
                >
                  {project.title}
                </h2>
                <div className="font-ui text-sm sm:text-base text-mist leading-relaxed">
                  {renderField(project.plainLine ?? project.oneLiner)}
                </div>
              </div>

              {project.cardSummary && (
                <dl className="space-y-3 pt-2 border-t border-line/40 font-ui text-sm leading-relaxed">
                  <div>
                    <dt className="font-mono text-xs text-[#F28C28] font-semibold">
                      The problem
                    </dt>
                    <dd className="text-mist mt-0.5">{project.cardSummary.problem}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs text-[#F28C28] font-semibold">
                      What I built
                    </dt>
                    <dd className="text-mist mt-0.5">{project.cardSummary.built}</dd>
                  </div>
                  {project.cardSummary.evidence[0]?.text && (
                    <div>
                      <dt className="font-mono text-xs text-[#F28C28] font-semibold">
                        Proof
                      </dt>
                      <dd className="text-feather/90 mt-0.5">
                        {project.cardSummary.evidence[0].text}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </div>
          </SystemWindow>
        </div>

        {/* Shared World Content Column (max-w-4xl) */}
        <div className="max-w-4xl mx-auto w-full space-y-6">
          {/* 1. Visualizer */}
          <div className="space-y-6 w-full">
            <div className="text-center space-y-2 max-w-xl mx-auto">
              <h3 className="font-display text-lg sm:text-xl font-bold text-feather">
                Five computers. One truth.
              </h3>
              <p className="font-mono text-xs text-mist">
                Ratify is a Raft consensus engine written in Rust. This is a live model of it. Try to make the nodes disagree: split the network, crash nodes, then lower the quorum and watch it break.
              </p>
              <p className="font-mono text-xs text-[#F28C28]/90 font-medium">
                Simplified teaching model. The real Ratify verification (TLA+, Porcupine) is described in the proof panel.
              </p>
              <p className="font-mono text-xs text-[#F28C28]/90 font-medium">
                {RATIFY_MODEL_SCOPE_NOTE}
              </p>
            </div>

            {isStaticMode ? (
              <RaftStaticDiagram />
            ) : (
              <DynamicRaftVizCanvas onClearScenario={handleScenarioClear} />
            )}
          </div>

          {/* 2. Action Row */}
          <ProjectActions project={project} variant="world" />

          {/* 3. Notices */}
          <ProjectNotice tone="warn">
            <div className="space-y-1">
              <div className="font-bold text-[#FBBF24] flex items-center gap-2">
                <span aria-hidden="true">⚠</span>
                <span>Limitation</span>
              </div>
              <div className="font-semibold text-feather">
                &ldquo;3-node, correctness project, not a performance benchmark.&rdquo;
              </div>
            </div>
          </ProjectNotice>

          {/* 4. Sandbox & Player */}
          <div className="space-y-4 w-full">
            <div className="text-center space-y-1">
              <h4 className="font-display text-base sm:text-lg font-bold text-feather">
                Try It Yourself &bull; Consensus Sandbox
              </h4>
              <p className="font-mono text-xs text-mist">
                Experiment with arbitrary crash, recover, partition, and client write events.
              </p>
            </div>

            {!isDesktop || reducedMotion || mode === "light" ? (
              <div className="p-4 rounded border border-line/60 bg-ink-2/60 text-center font-mono text-xs text-mist">
                The interactive consensus sandbox is available on desktop.
              </div>
            ) : !sandboxOpen ? (
              <div className="text-center py-2">
                <button
                  type="button"
                  onClick={() => setSandboxOpen(true)}
                  className="px-5 py-2.5 rounded border border-[#5EEAD4]/60 bg-[#5EEAD4]/15 hover:bg-[#5EEAD4]/25 text-[#5EEAD4] font-mono text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_12px_rgba(94,234,212,0.2)]"
                  aria-label="Open sandbox — interactive consensus sandbox"
                >
                  ▶ Open sandbox
                </button>
              </div>
            ) : (
              <DynamicRaftSandbox />
            )}
          </div>

          <div id="ratify-recording" className="scroll-mt-24 w-full">
            <details
              open={recordingOpen}
              onToggle={(e) => setRecordingOpen(e.currentTarget.open)}
              className="rounded border border-line/70 bg-ink/70 p-4 space-y-3"
            >
              <summary className="cursor-pointer font-mono text-xs sm:text-sm font-semibold text-star hover:text-feather focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star rounded">
                {recordingOpen ? "Hide technical details (terminal recording)" : "Show technical details (terminal recording)"}
              </summary>
              <div className="pt-2 space-y-3">
                <DynamicAsciinemaPlayer src="/demo_recording.cast" showDownloadFallback={false} />
                <ProjectNotice tone="warn">
                  Three-node correctness and verification project, not a throughput benchmark.
                </ProjectNotice>
              </div>
            </details>
          </div>

          {/* 5. Details Panel */}
          <div data-proof-panel="true" className="w-full">
            <ProjectDetails
              projectId="ratify"
              title="Technical details"
              evidenceContent={
                <div className="space-y-6">
                  {project.proofAsset && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
                        <h4 className="font-display text-sm sm:text-base font-bold text-feather">
                          Recording still frame
                        </h4>
                        <span className="font-mono text-xs text-[#F28C28] border border-[#F28C28]/40 bg-[#F28C28]/10 px-2 py-0.5 rounded">
                          Source: {project.proofAsset.source}
                        </span>
                      </div>
                      <div className="relative overflow-hidden rounded-lg border border-line bg-black/60 shadow-2xl">
                        <Image
                          src={project.proofAsset.src}
                          alt={project.proofAsset.alt}
                          width={project.proofAsset.width}
                          height={project.proofAsset.height}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-auto block"
                        />
                      </div>
                      <p className="font-mono text-xs sm:text-[13px] text-mist leading-relaxed">
                        {project.proofAsset.caption}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    <span className="font-mono text-xs sm:text-[13px] text-mist font-semibold block">
                      Verified claims:
                    </span>
                    {project.claims && project.claims.length > 0 ? (
                      <ClaimsList claims={project.claims} bulletColorClass="text-[#F28C28]" />
                    ) : (
                      <div className="font-ui text-sm text-mist/90">
                        {renderField(project.oneLiner)}
                      </div>
                    )}
                  </div>
                </div>
              }
              limitations={project.limits}
              plainLimits={project.plainLimits}
            />
          </div>
        </div>

        {/* Beat 6: Exit Stamp "Scenario cleared" */}
        <div className="flex flex-col items-center justify-center text-center space-y-4 pt-6">
          <div
            className={`transition-all duration-500 transform ${
              scenarioCleared ? "scale-100 opacity-100" : "scale-95 opacity-80"
            }`}
          >
            <div className="inline-flex items-center gap-3 border-2 border-[#F28C28] bg-[#F28C28]/10 px-6 py-3 rounded-sm font-mono text-sm sm:text-base uppercase tracking-widest text-[#F28C28] font-bold shadow-[0_0_24px_rgba(242,140,40,0.25)]">
              <span className="text-lg sm:text-xl">&#10003;</span>
              <span>Scenario cleared</span>
            </div>
          </div>

          <div className="pt-6">
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded border border-star/40 bg-ink-2/60 hover:bg-ink text-star font-mono text-xs tracking-wider uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star"
            >
              &larr; Back to Projects
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default RaftWorld;

