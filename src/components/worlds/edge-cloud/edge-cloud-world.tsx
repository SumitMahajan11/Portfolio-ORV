"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useMode } from "@/lib/flags";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { ProjectActions, ProjectDetails, ProjectNotice, ClaimsList } from "@/components/project";
import {
  ALL_EDGE_CLOUD_NODES,
  CONSTELLATION_BG,
  EDGE_CLOUD_VIZ_DISCLAIMER,
  PATH_A_D,
  PATH_C_D,
} from "@/lib/worlds/edge-cloud-data";
import { EdgeCloudLedger } from "./edge-cloud-ledger";

// Static SVG Diagram for SSR, SEO, noscript, and reduced motion
export function EdgeCloudStaticDiagram() {
  return (
    <div
      className="relative w-full rounded-md border border-[#1b2a36] bg-gradient-to-b from-[#0b141d] to-[#0a1119] p-4 text-[#e8f1f5] shadow-2xl overflow-hidden select-none"
      role="img"
      aria-label="Edge-Cloud Static Star-Network Routing Diagram: shortest path in amber and carbon-aware path in teal"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b2a36] pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#5eead4]" />
          <span className="font-mono text-xs text-[#5eead4] tracking-wider uppercase font-semibold">
            [Constellation_Star_Network]
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#8aa0ad] border border-[#1b2a36] px-2.5 py-1 rounded">
          Illustrative diagram (Static accessible view)
        </span>
      </div>

      <div className="relative w-full overflow-x-auto">
        <div className="min-w-[600px] w-full">
          <svg
            viewBox="0 0 1000 560"
            role="img"
            aria-label="Routing diagram: high-carbon shortest path through coal-grid hub and gas relay, and greener path through solar, wind, and hydro nodes."
            className="w-full h-auto block"
          >
            <defs>
              <radialGradient id="static-hA">
                <stop offset="0%" stopColor="#d9a850" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#d9a850" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="static-hC">
                <stop offset="0%" stopColor="#5eead4" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Constellation Stars and Lines */}
            <g opacity="0.4">
              {CONSTELLATION_BG.stars.map((star, i) => (
                <circle
                  key={`static-star-${i}`}
                  cx={star.cx}
                  cy={star.cy}
                  r={star.r}
                  fill="#7fa3b5"
                  opacity={star.opacity}
                />
              ))}
              {CONSTELLATION_BG.lines.map((ln, i) => (
                <line
                  key={`static-line-${i}`}
                  x1={ln.x1}
                  y1={ln.y1}
                  x2={ln.x2}
                  y2={ln.y2}
                  stroke="#2a4150"
                  opacity={0.5}
                />
              ))}
            </g>

            {/* Regional Glows */}
            <ellipse cx="450" cy="165" rx="270" ry="110" fill="url(#static-hA)" />
            <ellipse cx="540" cy="430" rx="300" ry="120" fill="url(#static-hC)" />

            {/* Shortest Path (Dim Amber, dashed) */}
            <path
              d={PATH_A_D}
              fill="none"
              stroke="#d9a850"
              strokeWidth={3}
              strokeDasharray="6 6"
              opacity="0.45"
            />

            {/* Greener Route (Cyan, solid) */}
            <path
              d={PATH_C_D}
              fill="none"
              stroke="#5eead4"
              strokeWidth={4}
              strokeLinecap="round"
            />

            {/* Nodes */}
            {ALL_EDGE_CLOUD_NODES.map((node) => {
              const isBig = node.id === "ingress" || node.id === "compute";
              const isAmber = node.category === "a";
              const col = isAmber ? "#d9a850" : "#5eead4";
              const isUpper = isAmber;
              const ty = isBig
                ? node.y + 52
                : isUpper
                ? node.y - 32
                : node.y + 36;

              return (
                <g key={`static-node-${node.id}`}>
                  {isBig && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={34}
                      fill={col}
                      opacity={0.14}
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isBig ? 20 : 13}
                    fill="#05080d"
                    stroke={col}
                    strokeWidth={2.5}
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isBig ? 8 : 4.5}
                    fill={col}
                  />
                  <text
                    x={node.x}
                    y={ty}
                    textAnchor="middle"
                    className="font-sans text-[15px] font-medium fill-[#cfe0e8]"
                  >
                    {node.name}
                  </text>
                  {!isBig && (
                    <text
                      x={node.x}
                      y={ty + (isUpper ? -17 : 17)}
                      textAnchor="middle"
                      className="font-mono text-[11px] fill-[#8aa0ad]"
                    >
                      {node.kind}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#1b2a36] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#8aa0ad]">
          <span>Shortest path (amber) vs Greener path (cyan)</span>
          <span className="text-[#5eead4] font-semibold">
            PATH: GREENER ROUTE SELECTED (CARBON-AWARE)
          </span>
        </div>
        <div className="pt-2 border-t border-[#1b2a36] font-sans text-xs text-[#8aa0ad]">
          <p>{EDGE_CLOUD_VIZ_DISCLAIMER}</p>
        </div>
      </div>
    </div>
  );
}

// Lazy-loaded interactive star network mission view
const DynamicEdgeCloudNetwork = dynamic(
  () => import("./edge-cloud-network").then((mod) => mod.EdgeCloudNetwork),
  {
    ssr: false,
    loading: () => <EdgeCloudStaticDiagram />,
  }
);

export interface EdgeCloudWorldProps {
  className?: string;
}

export function EdgeCloudWorld({ className = "" }: EdgeCloudWorldProps) {
  const { reducedMotion } = useMode();
  const [scenarioCleared, setScenarioCleared] = useState(false);

  const project: Project = projects.find((p) => p.id === "edge-cloud") || {
    id: "edge-cloud",
    title: "Edge-Cloud Orchestrator",
    status: "flagship",
    world: "edge-cloud",
    oneLiner: "Carbon-aware workload routing across edge and cloud.",
    claims: [],
    limits: [],
    links: { repo: null, demo: null, benchmark: null },
    costume: "star goggles",
    worldReady: true,
    published: true,
  };

  const handleScenarioClear = () => {
    setScenarioCleared(true);
  };

  return (
    <section
      id="edge-cloud"
      data-world="edge-cloud"
      className={`relative z-20 w-full min-h-screen py-20 sm:py-28 px-4 sm:px-6 bg-[radial-gradient(900px_400px_at_50%_0,#0e2a33,transparent_70%)] text-[#e8f1f5] ${className}`}
      aria-labelledby="edge-cloud-heading"
    >
      <div className="max-w-5xl mx-auto space-y-12 sm:space-y-16">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center justify-between border-b border-[#1b2a36] pb-4 font-mono text-xs">
          <div className="flex items-center gap-2 text-[#5eead4]">
            <span className="w-2 h-2 rounded-full bg-[#5eead4] animate-pulse" />
            <span className="uppercase tracking-widest">[ACT 3 &bull; WORLD: EDGE-CLOUD]</span>
          </div>
          <a
            href="#scenario-select"
            className="text-[#8aa0ad] hover:text-[#5eead4] transition-colors underline underline-offset-4 decoration-[#8aa0ad]/40 hover:decoration-[#5eead4]"
          >
            &uarr; Back to Scenario Select
          </a>
        </div>

        {/* Header & Scenario Introduction */}
        <div className="space-y-3">
          <div className="font-mono text-xs uppercase tracking-widest text-[#5eead4] font-medium">
            [Scenario 1: route the workload]
          </div>
          <h2
            id="edge-cloud-heading"
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-[#e8f1f5] drop-shadow-[0_0_28px_rgba(94,234,212,0.35)]"
          >
            Edge-Cloud Orchestrator
          </h2>
          <p className="font-sans text-base sm:text-lg text-[#8aa0ad] leading-relaxed max-w-2xl">
            One task, two possible routes. Watch the scheduler weigh them, then
            send the work where the energy is cleanest.
          </p>
        </div>

        {/* Shared World Content Column (max-w-4xl) */}
        <div className="max-w-4xl mx-auto w-full space-y-6">
          {/* 1. Visualizer */}
          <div className="w-full">
            {reducedMotion ? (
              <EdgeCloudStaticDiagram />
            ) : (
              <DynamicEdgeCloudNetwork onClearScenario={handleScenarioClear} />
            )}
          </div>

          {/* 2. Action Row */}
          <ProjectActions project={project} variant="world" />

          {/* 3. Notices */}
          {project.links.demo && project.links.liveDemoNote && (
            <ProjectNotice tone="info">
              {project.links.liveDemoNote}
            </ProjectNotice>
          )}

          {/* 4. Details Panel (Folded) */}
          <ProjectDetails
            projectId="edge-cloud"
            title="[READER'S RECORD]"
            evidenceContent={
              <div className="space-y-6">
                {project.claims.length > 0 && (
                  <div className="space-y-2">
                    <span className="font-mono text-xs text-mist uppercase tracking-wider font-semibold block">
                      VERIFIED CLAIMS:
                    </span>
                    <ClaimsList claims={project.claims} bulletColorClass="text-[#5eead4]" />
                  </div>
                )}
                {project.links.caseStudy && (
                  <p className="font-mono text-xs text-mist">
                    Case study:{" "}
                    <a
                      href={project.links.caseStudy}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-star hover:text-feather underline underline-offset-2"
                    >
                      {project.links.caseStudy} ↗
                    </a>
                  </p>
                )}
                <div className="space-y-3">
                  <span className="font-mono text-xs uppercase tracking-widest text-[#8aa0ad] block">
                    [SYSTEM LEDGER &bull; VERIFICATION]
                  </span>
                  <EdgeCloudLedger />
                </div>
              </div>
            }
            limitations={project.limits}
            plainLimits={project.plainLimits}
          />
        </div>

        {/* Exit Stamp: Scenario Cleared */}
        <div className="flex flex-col items-center justify-center text-center space-y-4 pt-6 border-t border-[#1b2a36]/60">
          <div
            className={`transition-all duration-500 transform ${
              scenarioCleared ? "scale-100 opacity-100" : "scale-95 opacity-80"
            }`}
          >
            <div className="inline-flex items-center gap-3 border-2 border-[#5eead4] bg-[#5eead4]/10 px-6 py-3 rounded-sm font-mono text-sm sm:text-base uppercase tracking-widest text-[#5eead4] font-bold shadow-[0_0_24px_rgba(94,234,212,0.2)]">
              <span className="text-lg sm:text-xl">&#10003;</span>
              <span>Scenario cleared</span>
            </div>
          </div>

          <div className="pt-2">
            <a
              href="#scenario-select"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded border border-[#5eead4]/40 bg-[#0d1a24] hover:bg-[#0b141d] text-[#5eead4] font-mono text-xs tracking-wider uppercase transition-colors"
            >
              &uarr; Return to Scenario Select
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default EdgeCloudWorld;
