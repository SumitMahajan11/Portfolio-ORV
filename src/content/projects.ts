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
          kind: "Local synthetic benchmark",
          text: "1,000 tasks, 100 simulated nodes, local PostgreSQL, 10 ms-paced submissions, 50 ms polling resolution. P99 508 ms, avg 261 ms (June 2026).",
          links: [
            {
              label: "Latency JSON ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/benchmarks/results/scheduling-latency-20260619.json",
              external: true,
            },
            {
              label: "scheduling-latency.ts ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/benchmarks/scripts/scheduling-latency.ts",
              external: true,
            },
          ],
        },
        {
          kind: "Simulation result",
          text: "11.41% less carbon (416 of 1,000 tasks deferred) on a synthetic 24 h carbon curve, not real grid data.",
          links: [
            {
              label: "Carbon JSON ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/benchmarks/results/carbon-benchmark-20260728.json",
              external: true,
            },
            {
              label: "Session txt ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/benchmarks/results/carbon-benchmark-session-20261128.txt",
              external: true,
            },
            {
              label: "carbon-benchmark.ts ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/benchmarks/scripts/carbon-benchmark.ts",
              external: true,
            },
          ],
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
        text: "Placement latency: End-to-end task scheduling achieved a 508 ms P99 latency (June 2026) across 1,000 synthetic HTTP/database placements.",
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
      "Placement latency (508 ms P99, June 2026), carbon reduction (11.41%), and micro-benchmark throughput (216k–366k placements/sec across runs: 366,387.6 RPS original run, 216,225.6 RPS re-run 2026-11-28) measure distinct dimensions and must not be compared.",
      "Full-stack run (1,000 tasks, 10 ms-paced submissions, 50 ms polling resolution, 100 nodes, PostgreSQL); not re-run on 2026-11-28.",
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
          text: "68 passing tests across a 3-node cluster with seeded fault injection (drop, partition, delay, reorder).",
          link: {
            label: "Recording ↓",
            href: "#ratify-recording",
            external: false,
          },
        },
        {
          kind: "Bounded TLA+ model checking",
          text: "TLC checked the abstract 3-node TLA+ model with no violations found in the bounded model (run log is not committed in repo); bounded state-space checking of the specification is not a universal proof of correctness or of compiled Rust code.",
        },
        {
          kind: "Model scope",
          text: "3 servers, 1 value, terms up to 3, log length up to 2, at most 2 messages in flight, 4 invariants (ElectionSafety, LogMatching, StateMachineSafety, LeaderCompleteness), and 1 property (LeaderAppendOnly). Bounded checking covers only these limits; it is not a proof for larger clusters or longer runs.",
          links: [
            {
              label: "RaftCore.tla ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/sources/ratify/tla/RaftCore.tla",
              external: true,
            },
            {
              label: "RaftCore.cfg ↗",
              href: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/sources/ratify/tla/RaftCore.cfg",
              external: true,
            },
          ],
        },
        {
          kind: "Linearizability & fuzzer",
          claimIndex: 2,
        },
      ],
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
        text: "Bounded TLA+ model checked with no violations found in the bounded model.",
        plain:
          "A formal model of the algorithm was checked by a tool, and no violations were found within the bounded model.",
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
          kind: "Two-hop finding vs. scanners",
          claimIndex: 3,
          link: {
            label: "Scanner outputs ↗",
            href: "https://github.com/SumitMahajan11/iac-verifier/tree/main/examples/checkov-tfsec-gap/outputs",
            external: true,
          },
        },
        {
          kind: "Test suite",
          claimIndex: 2,
          link: {
            label: "pytest-run.txt ↗",
            href: Z3_TEST_SUITE.sourceUrl,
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
    oneLiner: "Automated codebase reverse-engineering and build-sequence reconstruction.",
    plainLine: "Reconstructs how a public Git repository was built as progressive coding milestones.",
    claims: [
      {
        text: "11-layer deterministic and AI pipeline from repo ingestion to web dashboard.",
        plain:
          "An 11-layer pipeline from reading a repository to an interactive milestone dashboard.",
        evidence: "verified",
        source: "README",
      },
    ],
    limits: [
      "Tier 3 checks structure only; behavior is verified only when real tests exist (Tiers 1–2).",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/Backtrace",
      demo: null,
      benchmark: null,
    },
    costume: "magnifier",
    bullets: {
      problem: "Traditional code-exploration tools explain what a codebase is right now, not the logical order in which it was built.",
      built: "A FastAPI pipeline with AST parsers across 8 languages (Python, JS/TS, Go, Rust, Java, C/C++, Shell, TLA+), dependency-graph topological sorting into milestones, hybrid vector + dependency-graph RAG search, and isolated Piston sandbox execution.",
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
    oneLiner: "Desktop voice assistant with custom wake-word detection, SQLite memory, and permission-gated tool execution.",
    plainLine:
      "A desktop voice assistant that listens for a custom wake word, remembers past turns locally, and asks before running risky actions.",
    claims: [
      {
        text: "Held-out wake-word baseline evaluation recorded a +0.1590 acoustic margin gap (positives 0.9488–0.9940 vs. hard negatives up to 0.7898); Tier A integration tests verify permission gating, SQLite multi-turn memory across restarts, scheduler serialization, and Gemini quota backoff/pause.",
        plain:
          "On held-out test clips, the wake-word model separated positive clips (0.9488–0.9940) from the hardest negative clip (0.7898) by a +0.1590 margin, and integration tests cover permission checks, memory across restarts, and rate-limit handling.",
        evidence: "verified",
        source: "PROJECT_STATE.md",
      },
    ],
    limits: [
      "Live end-to-end verification with a physical microphone is deferred (blocked on host microphone mute/privacy toggle); pipeline logic is verified with pre-recorded WAV audio and loopback tests only.",
      "The +0.1590 wake-word margin is rated workable, not robust; a larger 65-sample dataset (40 positives, 25 hard negatives) is still needed to widen the margin to at least +0.30.",
      "In the saved full test run, pytest timed out after 45.16s and test_browser_agent plus test_concurrent_execution failed.",
    ],
    links: {
      repo: null,
      demo: null,
      benchmark: null,
    },
    costume: "headset",
    bullets: {
      problem:
        "Voice assistants can trigger falsely on bare words, send audio to the cloud unnecessarily, or run shell and coding commands without asking first.",
      built:
        "A Python desktop assistant with a custom openWakeWord ONNX detector (\"Hi Echo\", \"Hey Echo\"), Faster-Whisper post-wake speech-to-text, Piper-TTS, SQLite episodic memory, a planner/DAG executor, and permission-gated shell, browser, and coding-tool delegation (configurable Gemini or Ollama provider).",
      learned: null,
    },
    inDesign: false,
    inProgress: true,
    worldReady: false,
    published: true,
  },
  {
    id: "climate-compass",
    title: "ClimateCompass",
    status: "sidequest",
    world: "sidequest",
    oneLiner:
      "Couples thermal-comfort models with EnergyPlus simulations to compare passive shelter designs across 5 Indian climate zones.",
    plainLine:
      "Tests passive shelter designs across 5 Indian climate zones using EnergyPlus simulations (formerly ClimateAdapt-Comfort).",
    claims: [
      {
        text: "50 of 50 verified Pareto designs (10 per city across Jodhpur, Mumbai, New Delhi, Bengaluru, and Shimla) beat both reference shelters on all three objectives in direct EnergyPlus runs.",
        plain:
          "50 of 50 simulated designs beat both baseline shelters on comfort and energy across 5 Indian cities.",
        evidence: "verified",
        source: "README (private repo; no public link)",
      },
    ],
    limits: [
      "Private repository — source code link is intentionally omitted.",
      "The ML comfort model lost to the physical Adaptive 90% baseline (macro-F1 0.4785 vs. 0.4939, margin -0.0154), reported honestly as a negative result.",
      "Surrogate accuracy passed 22 of 25 city × target models (3 failed), and verified simulations cover one 20 m² single-zone shelter only.",
      "Material cost schedules are unfilled, so no cost or payback figures are claimed.",
    ],
    links: {
      repo: null,
      demo: null,
      benchmark: null,
    },
    costume: "compass",
    bullets: {
      problem:
        "Standard shelter designs often ignore local climate trade-offs between indoor discomfort hours and cooling/heating energy.",
      built:
        "A Python/FastAPI + Next.js decision-support app backed by EnergyPlus 26.2.0 simulations, NSGA-II multi-objective optimization, and XGBoost surrogates across 5 Indian climate zones.",
      learned: null,
    },
    inDesign: false,
    worldReady: false,
    published: true,
  },
  {
    id: "instaply",
    title: "Instaply",
    status: "sidequest",
    world: "sidequest",
    oneLiner:
      "Local-first Python job-application helper that scans ATS boards, scores matches, and autofills browser forms for review.",
    plainLine:
      "Local-first Python tool that scans job boards, scores listings, and prepares browser autofills for you to review and submit.",
    claims: [
      {
        text: "Core test suite passed 237 tests (exit 0) and api/tests passed 20 tests (exit 0) in local verification; autofill module defines 39 field rules.",
        plain:
          "237 core tests and 20 API tests passed locally, with 39 autofill field rules.",
        evidence: "verified",
        source: "README.md",
      },
    ],
    limits: [
      "worker/tests fails collection (4 import/module errors).",
      "CLI entry point declared in pyproject.toml (instaply.cli:main) does not exist, and agent/run.py has no --help flag.",
      "Live browser autofill, Gmail tracking, and end-to-end resume/cover-letter generation were not verified offline.",
      "Collaborator repository (MIT licensed) under github.com/Aditya-00a/Instaply.",
    ],
    links: {
      repo: "https://github.com/Aditya-00a/Instaply",
      demo: null,
      benchmark: null,
    },
    costume: "briefcase",
    bullets: {
      problem:
        "Searching across many ATS job boards and re-entering the same details into application forms takes hours.",
      built:
        "A local-first Python + SQLite agent with ATS board discovery, scoring, Playwright autofill rules, and a setup/doctor CLI (MIT licensed).",
      learned: null,
    },
    inDesign: false,
    inProgress: true,
    worldReady: false,
    published: true,
  },
  {
    id: "daily-dive",
    title: "Daily Dive",
    status: "sidequest",
    world: "sidequest",
    oneLiner: "A simple web app for one short learning topic a day that works offline and keeps your progress on your device.",
    plainLine:
      "A simple web app for one short learning topic a day that works offline and keeps your progress on your device.",
    claims: [
      {
        text: "Live app at https://daily-dive.vercel.app with 692 short topics across 12 categories and saved PDF smoke-test notes (for example, 12 topics extracted from a 13-page lecture with 4 flagged for review, and 3 topics from a 3-page lecture with 0 flagged).",
        plain:
          "You can open the live app at daily-dive.vercel.app. It includes 692 short topics across 12 categories.",
        evidence: "verified",
        source: "Live app, README.md, reports/smoke_run_1.txt",
        sourceUrl: "https://daily-dive.vercel.app",
      },
    ],
    limits: [
      "Progress, streaks, and uploads stay in your browser (localStorage and IndexedDB), even if you sign in.",
      "Summarizing your own uploaded files needs an optional Gemini API key that you enter in the browser.",
      "PDF extraction still flags some topic titles for review (for example, 4 of 12 titles—33.3%—in one smoke-test lecture).",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/Daily-Dive",
      demo: "https://daily-dive.vercel.app",
      benchmark: null,
    },
    costume: "book",
    bullets: {
      problem:
        "Most learning apps push endless feeds or long courses and ask for an account before you can start.",
      built:
        "A React and Vite web app that works offline, spins a topic wheel across 692 topics in 12 categories, schedules review reminders (1, 3, 7, and 14 days), tracks streaks, exports JSON backups, and reads uploaded PDFs, slides, docs, audio, and video in the browser.",
      learned: null,
    },
    inDesign: false,
    worldReady: false,
    published: true,
  },
  {
    id: "soybean-classifier",
    title: "Soybean Leaf Disease Classifier",
    status: "sidequest",
    world: "sidequest",
    oneLiner: "Checks if a photo is a soybean leaf, finds the leaf, classifies 17 disease or health classes, and shows a care plan.",
    plainLine:
      "Checks if a photo is a soybean leaf, finds the leaf, classifies 17 disease or health classes, and shows a care plan.",
    claims: [
      {
        text: "92.96% accuracy and 92.29% weighted F1 across 639 test samples (EfficientNet-B4 test metrics committed in reports/metrics/efficientnet_b4_test_metrics.json).",
        plain:
          "92.96% accuracy (92.29% weighted F1) across 639 test photos.",
        evidence: "verified",
        source: "reports/metrics/efficientnet_b4_test_metrics.json",
        sourceUrl:
          "https://github.com/SumitMahajan11/soyabean-leaf-disease-classifier/blob/main/reports/metrics/efficientnet_b4_test_metrics.json",
      },
    ],
    limits: [
      "The treatment advice uses curated templates, not a live LLM (LLM hooks are not connected by default).",
      "Performance is uneven across rare or hard classes — in the saved metrics file, anthracnose scored 0.20 precision, 0.09 recall, and 0.125 F1 across 22 test samples.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/soyabean-leaf-disease-classifier",
      demo: null,
      benchmark: null,
      proof:
        "https://github.com/SumitMahajan11/soyabean-leaf-disease-classifier/blob/main/reports/metrics/efficientnet_b4_test_metrics.json",
    },
    costume: "leaf headband",
    bullets: {
      problem:
        "Plant classifiers often mislabel random photos or non-soybean leaves and give a label without any guidance.",
      built:
        "A four-step Python pipeline (Flask API and CLI): a soybean verification check using 3,256 reference embeddings, YOLO leaf detection, an EfficientNet-B4 classifier for 17 classes, and a template-based care engine.",
      learned: null,
    },
    inDesign: false,
    worldReady: false,
    published: true,
  },
  {
    id: "lumina-clinical",
    title: "Lumina Clinical",
    status: "sidequest",
    world: "sidequest",
    oneLiner:
      "AI-assisted maternal and fetal health triage and antenatal care app built for rural ASHA workers and doctors (SIH 2.0).",
    plainLine:
      "Helps rural health workers flag high-risk pregnancy symptoms and manage antenatal care visits (built for Smart India Hackathon 2.0).",
    claims: [
      {
        text: "Combines XGBoost maternal and fetal risk models with ICMR/WHO-style clinical rule thresholds, a dual-role ASHA/doctor UI, an 8-language symptom chatbot with offline keyword fallback, and Twilio SMS reminder scheduling.",
        plain:
          "Combines risk models with clinical rules, separate worker/doctor views, 8-language symptom help with offline fallback, and SMS reminders.",
        evidence: "verified",
        source: "README (Aasha repo)",
      },
    ],
    limits: [
      "Hackathon prototype (Smart India Hackathon 2.0) — not validated for clinical deployment or real patient care.",
      "Uses synthetic demo patients and requires external API keys for Gemini chat and Twilio SMS (keyword fallback works offline).",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/Aasha",
      demo: null,
      benchmark: null,
    },
    costume: "medical kit",
    bullets: {
      problem:
        "Rural clinics often lack quick screening tools, paper records lead to missed checkups, and language barriers slow symptom reporting.",
      built:
        "A dual-role maternal and fetal triage app with intake forms, XGBoost + rule-based risk flags, a doctor review portal, 8-language symptom help, and SMS reminders.",
      learned: null,
    },
    inDesign: false,
    inProgress: true,
    worldReady: false,
    published: true,
  },
  {
    id: "reelclaim",
    title: "ReelClaim",
    status: "sidequest",
    world: "sidequest",
    oneLiner: "Audits promotional claims from YouTube Shorts, Reels, and TikTok captions against site and third-party evidence.",
    plainLine:
      "Cross-checks promotional claims in short-form videos against the target site, Wayback snapshots, and WHOIS records.",
    claims: [],
    limits: [
      "Instagram Reels require manual caption copy-paste (no automated scraping); YouTube Shorts use YouTube Data API v3 and caption retrieval with oEmbed/scraper fallback.",
      "On the repo's 50-case labeled benchmark, accuracy is 94.00% overall (47/50 in the committed run; compound-deadline stability is documented as a limitation), and claims backed only by the promoter's own site cannot exceed LIKELY_TRUE.",
    ],
    links: {
      repo: "https://github.com/SumitMahajan11/ReelClaim",
      demo: "https://reelclaim-frontend.vercel.app",
      benchmark: null,
    },
    costume: "magnifier",
    bullets: {
      problem: "Promotional reels make offers and guarantees that are hard to check against the promoter's own pages and independent records.",
      built: "A FastAPI + Next.js ledger (Playwright + BeautifulSoup4 crawler, YouTube Data API v3, Wayback, WHOIS, and 3-pass Gemini verification) that assigns four discrete confidence tiers (VERIFIED requires non-self-attested evidence).",
      learned: null, // [FILL]
    },
    inDesign: false,
    worldReady: false,
    published: true,
  },
  {
    id: "sunflower-detector",
    title: "AgriDetect AI (Sunflower Leaf Disease Detector)",
    status: "smaller",
    world: "sidequest",
    oneLiner:
      "EfficientNet-B0 classifier with Flask UI (78.82% ± 2.99% 5-fold CV, 83.53% on 85 held-out images).",
    plainLine:
      "EfficientNet-B0 classifier with Flask UI (78.82% ± 2.99% 5-fold CV, 83.53% on 85 held-out test images).",
    claims: [],
    limits: [],
    links: {
      repo: "https://github.com/SumitMahajan11/Sunflower-leaf-disease-detector",
      demo: null,
      benchmark: null,
    },
    costume: "",
    worldReady: false,
    published: true,
  },
  {
    id: "waste-classifier",
    title: "EcoWaste Classifier (Waste Classification System)",
    status: "smaller",
    world: "sidequest",
    oneLiner:
      "9-category PyTorch CNN classifier with Flask API and disposal tips (91.79% validation accuracy on 207 images).",
    plainLine:
      "9-category PyTorch CNN classifier with Flask API and disposal tips (91.79% validation accuracy on 207 images).",
    claims: [],
    limits: [],
    links: {
      repo: "https://github.com/SumitMahajan11/Waste-Classification-System",
      demo: null,
      benchmark: null,
    },
    costume: "",
    worldReady: false,
    published: true,
  },
];
