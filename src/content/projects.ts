import type { Project } from "./types";
import { Z3_TEST_SUITE } from "./z3-recorded";

export const RATIFY_MODEL_SCOPE_NOTE =
  "Teaching model: 5 nodes. Ratify's TLA+ model, integration tests and Porcupine linearizability tests run on 3 nodes. Membership-change tests grow the cluster from 3 to 4 and back.";

export const projects: Project[] = [
  {
    id: "edge-cloud",
    title: "Edge-Cloud Orchestrator",
    status: "flagship",
    world: "edge-cloud",
    oneLiner: "Carbon-aware workload routing across edge and cloud.",
    plainLine:
      "Sends each computing task to the edge or cloud location where the energy is cleanest.",
    cardSummary: {
      problem:
        "Standard schedulers ignore grid carbon intensity and cleaner-energy windows, while multi-service task updates can leave PostgreSQL and Redis out of sync after a mid-request failure.",
      built:
        "Built an 8-service backend (Fastify, Kafka, Redis, PostgreSQL) using Saga and Transactional Outbox patterns plus a TensorFlow.js-assisted scheduler with rule-based fallback. The carbon simulation replays 1,000 tasks across 5 regions over a 24-hour diurnal curve; the latency benchmark injects 1,000 synthetic HTTP tasks across 100 local simulated nodes.",
      technology: [
        "Node.js",
        "TypeScript",
        "Fastify",
        "Kafka",
        "Redis",
        "PostgreSQL",
        "Prisma",
        "TensorFlow.js",
        "Rust",
        "Docker",
      ],
      evidence: [
        {
          kind: "Synthetic benchmark",
          text: "508 ms P99 latency (261 ms avg) across 1,000 synthetic HTTP/PostgreSQL placements on 100 nodes (measured 2026-06-19; not production).",
          link: {
            label: "Latency JSON ↗",
            href: "https://github.com/SumitMahajan11/edge-cloud-orchestrator/blob/main/docs/benchmarks/results/scheduling-latency-20260619.json",
            external: true,
          },
        },
        {
          kind: "Simulation result",
          claimIndex: 2,
          link: {
            label: "Carbon JSON ↗",
            href: "https://github.com/SumitMahajan11/edge-cloud-orchestrator/blob/main/docs/benchmarks/results/carbon-benchmark-20260728.json",
            external: true,
          },
        },
      ],
      methodologyNote: {
        text: "Both numbers come from local synthetic runs (not production traffic) and measure separate system layers.",
        linkLabel: "Methodology (docs/benchmarks/README.md) ↗",
        href: "https://github.com/SumitMahajan11/edge-cloud-orchestrator/blob/main/docs/benchmarks/README.md",
        external: true,
      },
      limitIndex: 0,
    },
    claims: [
      {
        text: "Saga and Transactional Outbox patterns for distributed transactions.",
        plain:
          "Two standard ways to keep a multi-step update consistent across services, even if one step fails.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "Placement latency: End-to-end task scheduling achieved a 508 ms P99 latency (measured 2026-06-19) across 1,000 synthetic HTTP/database placements.",
        plain: "In 1,000 simulated tasks, 99 out of 100 were placed within 508 ms.",
        evidence: "verified",
        source: "docs/benchmarks/README.md",
      },
      {
        text: "Carbon reduction: Diurnal workload shifting deferred 416 tasks to clean energy windows, reducing total carbon emissions by 11.41%.",
        plain:
          "Delaying 416 tasks to cleaner-energy hours cut simulated emissions by 11.41%.",
        evidence: "verified",
        source: "docs/benchmarks/README.md",
      },
      {
        text: "Algorithmic throughput: In-memory multi-objective scheduler achieved 216k–366k placements/sec across runs (366,387.6 RPS original run, 216,225.6 RPS re-run 2026-11-28; P95 0.008–0.020 ms) in micro-benchmarks.",
        plain:
          "A speed test of the scheduler alone, in memory: 216k to 366k placement decisions per second. Not comparable with the two results above.",
        evidence: "verified",
        source: "docs/benchmarks/README.md",
      },
    ],
    limits: [
      "Simulated edge-cloud environment; latency figures come from simulated task placements, not a production deployment.",
      "Placement latency (508 ms P99, measured 2026-06-19), carbon reduction (11.41%), and micro-benchmark throughput (216k–366k placements/sec across runs: 366,387.6 RPS original run, 216,225.6 RPS re-run 2026-11-28) measure distinct dimensions and must not be compared.",
      "Full-stack run (1,000 tasks at 100 req/s, 100 nodes, PostgreSQL); not re-run on 2026-11-28.",
    ],
    plainLimits: [
      "The latency figures come from simulated task placements, not a production deployment.",
      "The latency, carbon and speed numbers measure different things. Do not compare them.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/Edge-Cloud-Orchestrator",
      architecture: "https://github.com/SumitMahajan11/Edge-Cloud-Orchestrator/blob/main/ARCHITECTURE.md",
      demo: "https://edge-cloud-orchestrator-web-swart.vercel.app/",
      liveDemoNote:
        "Free-tier demo. The backend may be asleep or temporarily offline, so login can fail. Source, tests and benchmark are linked above.",
      benchmark: "https://github.com/SumitMahajan11/edge-cloud-orchestrator/tree/main/docs/benchmarks",
      caseStudy: "https://resume-showcase-one.vercel.app/",
    },
    costume: "star goggles",
    worldReady: true,
    published: true,
  },
  {
    id: "ratify",
    title: "Ratify",
    status: "flagship",
    world: "raft",
    oneLiner: "From-scratch Rust Raft implementation.",
    plainLine:
      "A from-scratch Rust version of Raft, a method that lets several computers agree on one record even if some fail.",
    cardSummary: {
      problem:
        "Distributed nodes must keep one shared log consistent when networks drop, delay, reorder, or partition messages — and consensus bugs often hide in edge cases missed by happy-path tests.",
      built:
        "The core challenge is implementing Raft consensus from scratch in Rust (leader election, log replication, joint-consensus membership changes, fsync-before-ack WAL, and InstallSnapshot compaction) and verifying it with automated tests plus bounded model checking.",
      technology: [
        "Rust",
        "Tokio",
        "tonic/gRPC",
        "TLA+/TLC",
        "Porcupine",
        "GitHub Actions",
      ],
      evidence: [
        {
          kind: "Tests & fault injection",
          text: "68 passing tests across a 3-node cluster with seeded fault injection (drop, partition, delay, reorder), reproducing 4 historical bug classes.",
          link: {
            label: "Recording ↓",
            href: "#ratify-recording",
            external: false,
          },
        },
        {
          kind: "Bounded TLA+ model checking",
          text: "TLC checked the abstract 3-node TLA+ model with 0 invariant violations within checked bounds; bounded state-space checking of the specification is not a universal proof of correctness or of compiled Rust code.",
        },
        {
          kind: "Linearizability & fuzzer",
          claimIndex: 2,
        },
      ],
      missingBoundsFill: null, // [FILL: copy Ratify tla/RaftCore.tla and RaftCore.cfg into docs/sources/ratify/ to cite exact MaxTerm/MaxLogLen bounds in-repo]
      limitIndex: 0,
    },
    claims: [
      {
        text: "From-scratch Rust Raft implementation.",
        plain: "Raft is a method for several computers to keep one shared log in agreement.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "TLA+ model checked with no invariant violations.",
        plain:
          "A formal model of the algorithm was checked by a tool, and no safety rule was broken within the checked bounds.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "Linearizability verified with Porcupine plus own Wing & Gong checker.",
        plain:
          "Recorded runs were checked, with two checkers, so that reads and writes behave as if they happened one at a time.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "Reproduces 4 historical bug classes.",
        plain: "Tests reproduce 4 known kinds of consensus bugs.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "68 passing tests.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "UCB1 fuzzer: +32.36% stress reward over random.",
        plain:
          "Compared with choosing faults at random, it scored 32.36% higher on its stress-reward measure.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "Recorded demo exists.",
        evidence: "verified",
        source: "README",
      },
    ],
    limits: [
      "3-node, correctness project, not a performance benchmark.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/Ratify",
      demo: null,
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
  },
  {
    id: "iac-verifier",
    title: "iac-verifier",
    status: "flagship",
    world: "z3",
    oneLiner: "Z3-based reachability proofs on Terraform IAM and network graphs.",
    plainLine:
      "Checks cloud setup files (Terraform) for chains of permissions that give one account more access than intended.",
    cardSummary: {
      problem:
        "Single-resource Terraform security scanners check each role or policy in isolation, missing multi-step IAM chains where an external account assumes an intermediate role to reach a privileged target role.",
      built:
        "Encodes Terraform IAM and network graphs into Z3 SMT constraints to trace two-hop privilege-escalation chains — proving in the example fixture that account:111122223333 can assume jump_role and reach target_role — plus minimal-deletion auto-repair and checkable proof certificates.",
      technology: [
        "Python",
        "Z3 SMT Solver",
        "Terraform HCL",
        "ARM JSON",
        "Pytest",
        "Admission Webhook",
      ],
      evidence: [
        {
          kind: "Test suite",
          claimIndex: 2,
          link: {
            label: "pytest-run.txt ↗",
            href: Z3_TEST_SUITE.sourceUrl,
            external: true,
          },
        },
        {
          kind: "Two-hop finding vs. scanners",
          claimIndex: 3,
          link: {
            label: "Scanner outputs ↗",
            href: "https://github.com/SumitMahajan11/iac-verifier/tree/main/examples/checkov-tfsec-gap/outputs",
            external: true,
          },
        },
      ],
      limitIndex: 0,
    },
    claims: [
      {
        text: "Z3-based reachability proofs on Terraform IAM and network graphs.",
        plain:
          "Uses the Z3 solver to check, as a maths problem, whether one account can reach another through chained permissions.",
        evidence: "verified",
        source: "README",
      },
      {
        text: "Auto-repair engine and proof certificates.",
        plain:
          "Proposes a minimal edit to the config, then checks it again. A proof certificate is a checkable record of the result.",
        evidence: "verified",
        source: "README",
      },
      {
        text: Z3_TEST_SUITE.claimText,
        evidence: "verified",
        source: "docs/sources/z3/runs/pytest-run.txt",
        sourceUrl: Z3_TEST_SUITE.sourceUrl,
      },
      {
        text: "In the included fixture, Checkov flags CKV_AWS_61 on jump_role and 9 checks (including CKV_AWS_286) on target_policy, and TFSec flags AVD-AWS-0057 on target_policy, but neither reports the connected two-hop escalation path.",
        plain:
          "In the example, both scanners flag individual trust or wildcard issues on single blocks, but neither reports the connected two-hop chain that lets an external account assume jump_role and reach target_role.",
        evidence: "verified",
        source: "examples/checkov-tfsec-gap/outputs/checkov.txt, tfsec.txt",
        sourceUrl: "https://github.com/SumitMahajan11/iac-verifier/tree/main/examples/checkov-tfsec-gap/outputs",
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
    plainLimits: [
      "Automatic fixes work for AWS firewall rules and AWS permissions, and for Azure network firewall rules only. Not for GCP, ARM JSON or Azure Governance Policy.",
      "On a separate GCP test set (TerraGoat) it caught 1 issue, missed 1 it could model, and could not model 9 resources. Azure cases passed.",
      "For all 5 TerraGoat GCP files that contain resources, the tool could not build the graph, and the reason is not yet known.",
      "Public-access detection is a hand-written rule adjusted after testing, not a Z3 proof.",
      "The GCP test data was written by hand to check the rules, so it is not an independent benchmark.",
      "If Z3 times out or cannot decide, the result is UNKNOWN and is treated as unsafe.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/iac-verifier",
      demo: null, // [FILL]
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
  },
  {
    id: "backtrace",
    title: "Backtrace",
    status: "sidequest", // Stays sidequest until /docs/03 says otherwise
    world: "backtrace",
    oneLiner: "Reconstructs how a public Git repo was built, step by step.",
    plainLine: "Shows how a public code repository was built, step by step.",
    claims: [
      {
        text: "11-layer deterministic and AI pipeline from repo ingestion to web dashboard.",
        plain:
          "An 11-layer process using fixed rules and AI, from reading a repository to a web dashboard.",
        evidence: "verified",
        source: "README",
      },
    ],
    limits: [
      "Structure-only checks (Tier 3) do not verify behavior; behavior is verified only where real tests exist.",
      "Live demo link comes from the resume and was not independently checked.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/Backtrace",
      demo: "https://backtrace-pbsk.onrender.com",
      benchmark: null,
    },
    costume: "magnifier",
    bullets: {
      problem: "Code-exploration tools explain what a codebase is now, not how it was built.",
      built: "A FastAPI pipeline that parses ASTs, sorts the dependency graph, and rebuilds the build order as milestones.",
      learned: null, // [FILL]
    },
    inDesign: false,
    worldReady: false,
    published: true,
  },
  {
    id: "echo",
    title: "Echo",
    status: "sidequest",
    world: "sidequest",
    oneLiner: "voice assistant, wake-word, Gemini-backed for now, email/file/device control",
    claims: [],
    limits: [
      "Claims pending verification per phase.",
    ],
    links: {
      repo: null,
      demo: null,
      benchmark: null,
    },
    costume: "headset",
    bullets: {
      problem: null, // [FILL]
      built: null, // [FILL]
      learned: null, // [FILL]
    },
    inDesign: false,
    worldReady: false,
    published: false,
  },
  {
    id: "lumina-clinical",
    title: "Lumina Clinical",
    status: "sidequest",
    world: "sidequest",
    oneLiner: "maternal health risk-triage for ASHA workers, Smart India Hackathon",
    claims: [],
    limits: [
      "Pending verification from project source.",
    ],
    links: {
      repo: null,
      demo: null,
      benchmark: null,
    },
    costume: "medical kit",
    bullets: {
      problem: null, // [FILL]
      built: null, // [FILL]
      learned: null, // [FILL]
    },
    inDesign: false,
    worldReady: false,
    published: false,
  },
  {
    id: "reelclaim",
    title: "ReelClaim",
    status: "sidequest",
    world: "sidequest",
    oneLiner: "Audits promotional claims from YouTube Shorts and Instagram Reels against multi-source evidence.",
    plainLine:
      "Checks claims made in YouTube Shorts and Instagram Reels against the promoter's own terms and independent sources.",
    claims: [],
    limits: [
      "Accuracy benchmark figures from the resume are not reproduced in the repo, so none are shown here.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/ReelClaim",
      demo: "https://reelclaim-frontend.vercel.app",
      benchmark: null,
    },
    costume: "magnifier",
    bullets: {
      problem: "Promotional reels make claims that are hard to check against the promoter's own terms and independent sources.",
      built: "A FastAPI + Next.js ledger that crawls site terms, Wayback history, and WHOIS data, then assigns each claim a confidence tier.",
      learned: null, // [FILL]
    },
    inDesign: false,
    worldReady: false,
    published: true,
  },
];
