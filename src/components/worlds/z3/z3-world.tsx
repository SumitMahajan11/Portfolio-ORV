"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import Image from "next/image";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { renderField } from "@/components/ui/fill-badge";
import { SystemWindow } from "@/components/system-window";
import { ProjectActions, ProjectDetails, ProjectNotice, ClaimsList } from "@/components/project";
import { useMode } from "@/lib/flags";
import { Z3_TEST_SUITE } from "@/lib/worlds/z3-viz";
import { Z3StaticDiagram } from "./z3-static-diagram";
import { ProviderCoverageTable } from "./provider-coverage-table";

// Lazy-load the interactive Z3 visualizer canvas
const DynamicZ3VizCanvas = dynamic(
  () => import("./z3-viz-canvas").then((mod) => mod.Z3VizCanvas),
  {
    ssr: false,
    loading: () => <Z3StaticDiagram />,
  }
);

export interface Z3WorldProps {
  className?: string;
}

/**
 * Z3World Component:
 * Flagship World: iac-verifier (Z3) — Hunter x Hunter: Nen Vows theme.
 *
 * Rules:
 * - Scoped via data-world="z3"
 * - Server-rendered text content for SEO & accessibility
 * - Dynamic client-only visualization with static fallback (5 captioned frames)
 * - Label: "Recorded output of the real tool (iac-verifier, commit 6ed26e409270f296a2ecb7a1b3d01e0689ade954, 2026-11-08)"
 * - Proof panel from verified content only (/docs/03-CONTENT-BIBLE.md)
 * - Biyoo costume hook: chain bracelet
 */
export function Z3World({ className = "" }: Z3WorldProps) {
  const { reducedMotion } = useMode();
  const [scenarioCleared, setScenarioCleared] = useState(false);
  const proofTriggerRef = useRef<HTMLButtonElement>(null);
  const proofDialogRef = useRef<HTMLDialogElement>(null);

  // Retrieve iac-verifier project data from content
  const project: Project = projects.find((p) => p.id === "iac-verifier") || {
    id: "iac-verifier",
    title: "iac-verifier",
    status: "flagship",
    world: "z3",
    oneLiner: "Z3-based reachability proofs on Terraform IAM and network graphs.",
    claims: [
      {
        text: Z3_TEST_SUITE.claimText,
        evidence: "verified",
        source: "docs/sources/z3/runs/pytest-run.txt",
        sourceUrl: Z3_TEST_SUITE.sourceUrl,
      },
    ],
    limits: [
      "Auto-repair covers AWS (Security Groups and IAM policies) and Azure NSG only; unsupported for GCP resources, ARM JSON templates, and Azure Governance Policies.",
      "On independent TerraGoat GCP baseline: 1 flagged, 1 modeled but missed before fix, and 9 resources not modeled by the SMT engine (Azure TerraGoat test cases passed; GCP baseline has gaps).",
      "All 5 resource-bearing TerraGoat GCP files are UNRESOLVABLE at graph level (reason undiagnosed).",
      "Public IAM exposure is a rule-based check tuned post-hoc, not a formal SMT proof.",
      "GCP corpus is a hand-authored regression dataset for specification conformance, not an independent benchmark.",
      "Solver timeout or incompleteness returns UNKNOWN, which fails closed and is never treated as safe.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/iac-verifier",
      demo: null,
      benchmark: null,
      proof: "https://github.com/SumitMahajan11/iac-verifier/tree/main/examples/checkov-tfsec-gap",
    },
    proofAsset: {
      src: "/proofs/iac-verifier-proof.webp",
      width: 2200,
      height: 1316,
      alt: "iac-verifier Z3 SMT solver verification output finding the connected two-hop privilege escalation path in examples/checkov-tfsec-gap where Checkov and TFSec only flag individual trust/wildcard issues",
      caption: "Real tool output from examples/checkov-tfsec-gap/: Z3 SMT finds 2-hop escalation path [SAT]; auto-repair removes the trust statement that lets the account assume jump_role; re-verified UNSAT.",
      source: "real tool output",
    },
    costume: "chain bracelet",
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
      id="iac-verifier"
      data-world="z3"
      className={`relative z-20 w-full min-h-screen py-16 sm:py-24 px-4 sm:px-6 scroll-mt-28 lg:scroll-mt-24 bg-[radial-gradient(ellipse_at_top,_rgba(14,42,51,0.45)_0%,_rgba(5,8,13,0.95)_80%)] text-feather ${className}`}
      aria-labelledby="z3-world-title"
    >
      <div className="max-w-5xl mx-auto space-y-16 sm:space-y-24">
        {/* Navigation & Breadcrumb */}
        <div className="flex items-center justify-between border-b border-line/60 pb-4 font-mono text-xs sm:text-[13px]">
          <div className="flex items-center gap-2 text-[#5EEAD4]">
            <span className="w-2 h-2 rounded-full bg-[#5EEAD4] animate-pulse" />
            <span className="font-semibold">{project.title}</span>
          </div>
        </div>

        {/* Project Overview: Problem, What I built, One proof */}
        <div className="max-w-2xl mx-auto">
          <SystemWindow title="Project overview">
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <h2
                  id="z3-world-title"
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
                    <dt className="font-mono text-xs text-[#5EEAD4] font-semibold">
                      The problem
                    </dt>
                    <dd className="text-mist mt-0.5">{project.cardSummary.problem}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs text-[#5EEAD4] font-semibold">
                      What I built
                    </dt>
                    <dd className="text-mist mt-0.5">{project.cardSummary.built}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs text-[#5EEAD4] font-semibold">
                      Proof
                    </dt>
                    <dd className="text-feather/90 mt-0.5">
                      {project.claims[3]?.plain ?? project.claims[3]?.text ?? project.claims[2]?.text}
                    </dd>
                  </div>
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
                Every role passes the linter. The chain still reaches admin.
              </h3>
              <p className="font-mono text-xs text-mist">
                Seal admin_role from the outside. The verifier proves reachability across transitive IAM roles using SMT constraints.
              </p>
            </div>

            {isStaticMode ? (
              <Z3StaticDiagram />
            ) : (
              <DynamicZ3VizCanvas onClearScenario={handleScenarioClear} />
            )}
          </div>

          {/* 2. Action Row */}
          <ProjectActions project={project} variant="world" />

          {/* 3. Limitation Notice */}
          <ProjectNotice tone="warn">
            GCP Auto-Repair: Not supported
          </ProjectNotice>

          {/* 4. Technical Details Panel (Collapsed by default, contains logs, Terraform output, and coverage matrix) */}
          <div data-proof-panel="true" className="w-full">
            <ProjectDetails
              projectId="iac-verifier"
              title="Technical details"
              evidenceContent={
                <div className="space-y-6">
                  {project.proofAsset && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
                        <span className="font-mono text-xs text-[#5EEAD4] font-semibold">
                          Verification output and repair status
                        </span>
                        <span className="font-mono text-xs text-[#5EEAD4] border border-[#5EEAD4]/40 bg-[#5EEAD4]/10 px-2 py-0.5 rounded">
                          Source: {project.proofAsset.source}
                        </span>
                      </div>

                      <button
                        ref={proofTriggerRef}
                        type="button"
                        onClick={() => proofDialogRef.current?.showModal()}
                        aria-label="Open full-size visual proof image"
                        className="relative block w-full cursor-zoom-in overflow-hidden rounded-lg border border-line bg-black/70 shadow-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]"
                      >
                        <Image
                          src={project.proofAsset.src}
                          alt={project.proofAsset.alt}
                          width={project.proofAsset.width}
                          height={project.proofAsset.height}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-auto block"
                        />
                      </button>

                      <dialog
                        ref={proofDialogRef}
                        aria-label="Full-size Z3 visual proof"
                        onClose={() => proofTriggerRef.current?.focus()}
                        onClick={(e) => {
                          if (e.target === e.currentTarget) {
                            proofDialogRef.current?.close();
                          }
                        }}
                        className="m-auto max-h-[95vh] max-w-[95vw] overflow-auto rounded-lg border border-line bg-black/95 p-3 text-bone shadow-2xl backdrop:bg-black/85"
                      >
                        <div className="mb-2 flex items-center justify-between gap-4">
                          <span className="font-mono text-xs text-[#5EEAD4]">
                            Full-size output ({project.proofAsset.width}&times;{project.proofAsset.height})
                          </span>
                          <button
                            type="button"
                            onClick={() => proofDialogRef.current?.close()}
                            className="rounded border border-line px-2.5 py-1 font-mono text-xs text-bone hover:border-[#5EEAD4] hover:text-[#5EEAD4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]"
                          >
                            Close (Esc)
                          </button>
                        </div>
                        <Image
                          src={project.proofAsset.src}
                          alt={project.proofAsset.alt}
                          width={project.proofAsset.width}
                          height={project.proofAsset.height}
                          unoptimized
                          className="block max-w-none h-auto"
                        />
                      </dialog>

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
                      <ClaimsList claims={project.claims} bulletColorClass="text-[#5EEAD4]" />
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
              coverageContent={
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs sm:text-[13px] text-mist font-semibold">
                      Provider coverage matrix
                    </span>
                    <span className="font-mono text-xs text-[#EF4444] font-medium">
                      GCP Auto-Repair: Not supported
                    </span>
                  </div>
                  <ProviderCoverageTable />
                </div>
              }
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
            <div className="inline-flex items-center gap-3 border-2 border-[#5EEAD4] bg-[#5EEAD4]/10 px-6 py-3 rounded-sm font-mono text-sm sm:text-base uppercase tracking-widest text-[#5EEAD4] font-bold shadow-[0_0_24px_rgba(94,234,212,0.25)]">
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

export default Z3World;

