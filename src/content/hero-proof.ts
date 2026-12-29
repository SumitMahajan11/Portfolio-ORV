import type { World } from "./types";

/**
 * Hero proof cards. Every figure below is already a verified claim in
 * projects.ts (source noted per line). Nothing here is new data.
 */
export interface HeroProofCard {
  world: World;
  project: string;
  label: string;
  metric: string;
  detail: string;
  link?: string;
  linkLabel?: string;
}

export const heroProof: readonly HeroProofCard[] = [
  {
    world: "edge-cloud",
    project: "Edge-Cloud Orchestrator",
    label: "Carbon-Aware Routing",
    metric: "508 ms P99 (synthetic)",
    detail: "1,000 synthetic task placements (June 2026)", // projects.ts: edge-cloud (docs/benchmarks)
    link: "https://github.com/SumitMahajan11/edge-cloud-orchestrator/tree/main/docs/benchmarks",
    linkLabel: "Benchmark ↗",
  },
  {
    world: "raft",
    project: "Ratify",
    label: "From-scratch Rust Raft",
    metric: "68 tests",
    detail: "Bounded TLA+ model checked; no violations found in the bounded model", // projects.ts: ratify (README)
    link: "/projects/ratify#ratify-recording",
    linkLabel: "Recording ↓",
  },
  {
    world: "z3",
    project: "iac-verifier",
    label: "Z3 Reachability Proofs",
    metric: "277 tests, 28 Nov 2026 run",
    detail: "Checkov and TFSec flag per-resource trust/wildcard issues; neither reports the connected 2-hop path in this fixture", // projects.ts: iac-verifier (examples/checkov-tfsec-gap, docs/sources/z3/runs/pytest-run.txt)
    link: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/sources/z3/runs/pytest-run.txt",
    linkLabel: "pytest-run.txt ↗",
  },
];
