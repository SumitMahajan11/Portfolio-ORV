import type { Skill, SkillCategory } from "./types";

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  "Backend & Software Engineering",
  "Cloud & Infrastructure",
  "Systems & Verification",
] as const;

export const skills: Skill[] = [
  // Backend & Software Engineering
  {
    name: "Python",
    category: "Backend & Software Engineering",
    evidenceTag: "Used in projects",
    story:
      "Built FastAPI backends, SQLAlchemy/Alembic persistence, AST parsers, and Pytest verification suites across iac-verifier, Backtrace, and ReelClaim.",
    proofProjectIds: ["iac-verifier", "backtrace", "reelclaim"],
    evidenceNote: "requirements.txt, pyproject.toml, Resume PDF",
  },
  {
    name: "TypeScript / Node.js",
    category: "Backend & Software Engineering",
    evidenceTag: "Used in projects",
    story:
      "Built the 8-service Fastify/Prisma backend and Vitest suite for Edge-Cloud Orchestrator, plus Next.js frontends and Babel AST parser scripts.",
    proofProjectIds: ["edge-cloud", "reelclaim", "backtrace"],
    evidenceNote: "package.json workspaces, Resume PDF",
  },
  {
    name: "Rust",
    category: "Backend & Software Engineering",
    evidenceTag: "Used in projects",
    story:
      "Implemented Ratify's Raft state machine, WAL, and Tokio/gRPC cluster harness from scratch, plus the Edge-Cloud Rust edge-agent.",
    proofProjectIds: ["ratify", "edge-cloud"],
    evidenceNote: "Cargo.toml workspace & crates, apps/agent/Cargo.toml",
  },
  {
    name: "REST APIs",
    category: "Backend & Software Engineering",
    evidenceTag: "Used in projects",
    story:
      "Designed Fastify and FastAPI HTTP services with OpenAPI specs, JWT/OAuth auth, rate limiting, and typed validation.",
    proofProjectIds: ["edge-cloud", "backtrace", "reelclaim", "iac-verifier"],
    evidenceNote: "apps/api/package.json (Fastify), requirements.txt (FastAPI)",
  },
  {
    name: "PostgreSQL",
    category: "Backend & Software Engineering",
    evidenceTag: "Used in projects",
    story:
      "Used Prisma and SQLAlchemy/Alembic migrations with PostgreSQL across Edge-Cloud Orchestrator, Backtrace, and ReelClaim.",
    proofProjectIds: ["edge-cloud", "backtrace", "reelclaim"],
    evidenceNote: "@prisma/client, psycopg2-binary, alembic, CI postgres services",
  },
  {
    name: "Redis",
    category: "Backend & Software Engineering",
    evidenceTag: "Used in projects",
    story:
      "Used Redis (ioredis, Redlock, redis-py) for distributed coordination, caching, and per-client rate limiting.",
    proofProjectIds: ["edge-cloud", "backtrace"],
    evidenceNote: "apps/api/package.json (ioredis), requirements.txt (redis)",
  },

  // Cloud & Infrastructure
  {
    name: "Docker",
    category: "Cloud & Infrastructure",
    evidenceTag: "Used in projects",
    story:
      "Authored multi-stage Dockerfiles across four repositories (Edge-Cloud, iac-verifier, Backtrace, ReelClaim) and Compose stacks across three (Edge-Cloud, Backtrace, ReelClaim) for local/CI testing and service packaging.",
    proofProjectIds: ["edge-cloud", "iac-verifier", "backtrace", "reelclaim"],
    evidenceNote: "Dockerfile, Dockerfile.webhook, docker-compose.yml",
  },
  {
    name: "Kubernetes / Cloud Orchestration",
    category: "Cloud & Infrastructure",
    evidenceTag: "Used in projects",
    story:
      "Built a Kubernetes operator client and CRD definitions in Edge-Cloud Orchestrator and tested iac-verifier's validating admission webhook in KinD CI (local/CI tooling, not production cluster ops).",
    proofProjectIds: ["edge-cloud", "iac-verifier"],
    evidenceNote: "@kubernetes/client-node, k8s/ manifests, KinD CI workflow",
  },
  {
    name: "GitHub Actions CI/CD",
    category: "Cloud & Infrastructure",
    evidenceTag: "Used in projects",
    story:
      "Configured automated test matrices, TLA+/Porcupine checks, KinD webhook integration tests, and container builds in GitHub Actions.",
    proofProjectIds: ["edge-cloud", "ratify", "iac-verifier", "backtrace", "reelclaim"],
    evidenceNote: ".github/workflows/*.yml across all 5 repos",
  },
  {
    name: "Terraform",
    category: "Cloud & Infrastructure",
    evidenceTag: "Used in projects",
    story:
      "Parsed Terraform HCL configurations and resource graphs with python-hcl2 to model IAM and network security properties in iac-verifier.",
    proofProjectIds: ["iac-verifier"],
    evidenceNote: "python-hcl2, parser/hcl_parser.py, .tf fixtures",
  },
  {
    name: "IaC Security",
    category: "Cloud & Infrastructure",
    evidenceTag: "Used in projects",
    story:
      "Built multi-hop IAM and security-group reachability verification, minimal AST auto-repair, and Checkov/TFSec gap fixtures in iac-verifier.",
    proofProjectIds: ["iac-verifier"],
    evidenceNote: "iac-verifier encoder/, solver/, examples/checkov-tfsec-gap",
  },
  {
    name: "Linux",
    category: "Cloud & Infrastructure",
    evidenceTag: "Familiar / coursework",
    story:
      "Completed Red Hat System Administration I (RH124) and II (RH134) coursework; used Linux containers and Ubuntu CI runners across projects.",
    proofProjectIds: [],
    resumeProof: {
      label: "Resume (RH124 & RH134)",
      href: "/resume/Sumit-Mahajan-Backend.pdf",
    },
    evidenceNote: "Resume PDF certifications (RH124, RH134) & Linux Docker/CI",
  },

  // Systems & Verification
  {
    name: "TLA+",
    category: "Systems & Verification",
    evidenceTag: "Used in projects",
    story:
      "Authored RaftCore.tla and ran bounded TLC model checking in CI (3 servers, 4 invariants, 1 property, 0 violations found in bounds).",
    proofProjectIds: ["ratify"],
    evidenceNote: "tla/RaftCore.tla, tla/RaftCore.cfg, .github/workflows/ci.yml",
  },
  {
    name: "Z3 / SMT",
    category: "Systems & Verification",
    evidenceTag: "Used in projects",
    story:
      "Encoded Terraform IAM and network graphs into Z3 SMT constraints to produce SAT witnesses, UNSAT proof certificates, and minimal repairs.",
    proofProjectIds: ["iac-verifier"],
    evidenceNote: "z3-solver in requirements.txt & pyproject.toml",
  },
  {
    name: "Distributed Systems",
    category: "Systems & Verification",
    evidenceTag: "Used in projects",
    story:
      "Implemented Raft consensus (leader election, WAL, InstallSnapshot, joint consensus) verified with Porcupine linearizability and Saga/Outbox coordination.",
    proofProjectIds: ["ratify", "edge-cloud"],
    evidenceNote: "Ratify (Raft + Porcupine + UCB1 fuzzer), Edge-Cloud (Kafka, Saga, Outbox)",
  },
];
