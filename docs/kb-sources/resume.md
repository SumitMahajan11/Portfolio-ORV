# Sumit Mahajan — Grounded Resume & Portfolio Knowledge Source

> Public KB source extracted from `public/resume/Sumit-Mahajan-Backend.pdf` (1 page) and cross-checked against `src/content/*` and committed repo facts (`docs/sources/z3/FACTS.md`, `docs/sources/z3/runs/pytest-run.txt`).
> Redacted / excluded: phone, raw email, street address, CGPA/grades, salary/rates, unpublished drafts (`echo`, `lumina-clinical`), uncommitted 3-run compound-deadline percentages (`ReelClaim` 83.33%), and unverified live-demo uptime claims.
> Every chunk below carries a stable Chunk ID, exact source attribution, and a receipt link.

---

## Grounded Chunks & Stable Source Map

### `kb-identity-role`
- **Topic:** Identity, Degree, College & Graduation
- **Text:** Sumit Mahajan (full name on public resume PDF: Sumit Narendra Mahajan) is studying as a third-year B.Tech Computer Science Engineering (CSE) undergraduate at Pimpri Chinchwad University (PCU) in Pune, with college graduation in March 2028 (Aug 2024 – Mar 2028, when his degree ends). His focus is centered on systems engineering, distributed infrastructure, and how complex systems behave under fault conditions. His public backend-focused resume PDF (`Sumit-Mahajan-Backend.pdf`) is titled "Backend Developer Intern".
- **Source:** `src/content/identity.ts:4,6-9`, `src/components/home/archive-hero.tsx:58`, `src/content/about.ts:6`, `PDF p.1` ("SUMIT NARENDRA MAHAJAN", "Backend Developer Intern", EDUCATION)
- **Receipt:** `#hero-scene` (`Identity / Hero`)

### `kb-summary-engineering`
- **Topic:** Engineering Summary & Core Systems Focus
- **Text:** With a systems engineering background, Sumit designs and ships backend and distributed systems in Rust, Node.js/TypeScript, and Python (FastAPI) with automated testing, focusing on distributed infrastructure, formal verification, and fault tolerance.
- **Source:** `PDF p.1` (SUMMARY), `src/content/about.ts:6-7`
- **Receipt:** `#scenario-select` (`Flagship Projects`)

### `kb-summary-flagship-projects`
- **Topic:** Flagship Systems Overview (Edge-Cloud, Ratify, iac-verifier, Backtrace, ReelClaim)
- **Text:** Sumit has built three flagship systems—Edge-Cloud Orchestrator (an 8-service event-driven platform with Kafka, Redis, and PostgreSQL), Ratify (a from-scratch Rust Raft consensus implementation verified with bounded TLA+ and fault injection), and iac-verifier (Python + Z3 reachability proofs for Terraform)—plus Backtrace (repository reverse-engineering API) and ReelClaim (claim-verification API).
- **Source:** `PDF p.1` (SUMMARY), `src/content/about.ts:7`, `src/content/projects.ts:9-355`
- **Receipt:** `#scenario-select` (`Flagship Projects`)

### `kb-summary-client-delivery`
- **Topic:** Client Delivery Overview (AutoCure)
- **Text:** Sumit built AutoCure, a freelance full-stack client e-commerce web application handed off in production.
- **Source:** `PDF p.1` (SUMMARY, EXPERIENCE: AutoCure)
- **Receipt:** `/resume/Sumit-Mahajan-Backend.pdf` (`Resume PDF`)

### `kb-availability-internships`
- **Topic:** Internships, Availability & Work Goals
- **Text:** Graduating in March 2028, Sumit is actively looking for software engineering internships and collaborative opportunities where distributed reliability and formal correctness are taken seriously. His backend-focused public resume highlights freelance client delivery (AutoCure, May–Jun 2026) and backend internship readiness across Node.js/TypeScript and Python.
- **Source:** `src/content/about.ts:6,8`, `src/content/identity.ts:9`, `PDF p.1` ("Backend Developer Intern", EXPERIENCE: AutoCure May–Jun 2026)
- **Receipt:** `#contact` (`Contact / Availability`)

### `kb-goals-gsoc`
- **Topic:** GSoC 2027 & Open-Source Contributions
- **Text:** Sumit has not contributed merged external open-source PRs yet (no external contributions claimed); his open-source work is his public repositories on GitHub (`https://github.com/SumitMahajan11`), and he is preparing for GSoC 2027 with CNCF projects (such as Kubeflow or KubeVirt).
- **Source:** `src/content/identity.ts:11`, `src/content/about.ts:8`
- **Receipt:** `#about` (`Chapter 0 / Origin`)

### `kb-contact-routing`
- **Topic:** Contact Form & Public Links
- **Text:** To reach Sumit, use the contact form on this page (`#contact`) — his personal email address, phone number, and street address are not posted here. Public profiles and downloads: GitHub (`https://github.com/SumitMahajan11`), LinkedIn (`https://www.linkedin.com/in/sumit-mahajan-142903324`), and the public Resume PDF (`/resume/Sumit-Mahajan-Backend.pdf`).
- **Source:** `src/content/identity.ts:12-17`, `src/app/skip/page.tsx:517`, `PDF p.1` (GitHub/LinkedIn links; personal email omitted)
- **Receipt:** `#contact` (`Contact Form`)

### `kb-skills-stack`
- **Topic:** Technical Skills, Languages & Stack
- **Text:** Strongest languages: Node.js/TypeScript (Edge-Cloud Orchestrator, ReelClaim, Backtrace) and Python/FastAPI (iac-verifier, Backtrace, ReelClaim); also builds systems in Rust (Ratify, Edge-Cloud Orchestrator), SQL/PostgreSQL, and C# (coursework/familiarity). Evidenced skills are grouped into Backend & Software Engineering (Python, TypeScript/JavaScript, Node.js, Rust, Fastify, FastAPI, Django, Flask, REST APIs, PostgreSQL, Prisma, SQLAlchemy, Alembic, Redis, Kafka, WebSocket, JWT/OAuth, rate limiting), Cloud & Infrastructure (Docker, Kubernetes operator client and KinD CI testing, GitHub Actions CI/CD, Terraform, IaC Security, Linux RH124/RH134 coursework), and Systems & Verification (TLA+, Z3/SMT, Distributed Systems). Additional resume and observability tools include C#, SQL, Supabase, SQLite, Pytest, Vitest, Playwright, Git, Postman, Render, Vercel, Railway, Prometheus, Grafana, Jaeger, and Sentry.
- **Source:** `PDF p.1` (TECHNICAL SKILLS, PROJECTS observability tools), `src/content/skills.ts`
- **Receipt:** `#readers-record` (`Skills Section`)

### `kb-exp-autocure`
- **Topic:** Freelance Client Delivery — AutoCure Experience
- **Text:** From May to June 2026, Sumit worked as sole developer on AutoCure (`autocure.in`), a freelance full-stack client e-commerce project built with Next.js, TypeScript, Prisma, PostgreSQL (Supabase), Razorpay, and Vercel. AutoCure was delivered in 5 weeks with authentication, cart, wishlist, order tracking across 5 product categories, Prisma/PostgreSQL API routes, Razorpay live payments (including live-mode KYC), and 16 resolved tracked production issues through client handoff (external site availability is not monitored here).
- **Source:** `PDF p.1` (EXPERIENCE: AutoCure)
- **Receipt:** `/resume/Sumit-Mahajan-Backend.pdf` (`Resume PDF`)

### `kb-proj-edge-cloud`
- **Topic:** Edge-Cloud Orchestrator (Architecture, Patterns & Links)
- **Text:** Edge-Cloud Orchestrator is an 8-service carbon-aware workload orchestration platform across edge and cloud built with Node.js, TypeScript, Fastify, Kafka, Redis, PostgreSQL database, Prisma, TensorFlow.js-assisted scheduler with rule-based fallback, Rust, and Docker (instrumented with Prometheus, Grafana, and Jaeger). It uses Saga and Transactional Outbox patterns so mid-transaction failures cannot leave state inconsistent across PostgreSQL and Redis, alongside a token-based auth layer. Repo: `https://github.com/SumitMahajan11/Edge-Cloud-Orchestrator`; external free-tier demo link: `https://edge-cloud-orchestrator-web-swart.vercel.app/` (free-tier backend may sleep or be offline, so demo availability is not guaranteed).
- **Source:** `src/content/projects.ts:9-130`, `PDF p.1` (Edge-Cloud Orchestrator bullets 1 & 3)
- **Receipt:** `#edge-cloud` (`Edge-Cloud Orchestrator`)

### `kb-proj-edge-cloud-benchmarks`
- **Topic:** Edge-Cloud Orchestrator (Local Synthetic Latency, Carbon Simulation & Scheduler Throughput)
- **Text:** Across local synthetic benchmarks and simulation runs (not production traffic): end-to-end task scheduling achieved 508 ms P99 and 261 ms average latency over 1,000 synthetic placements (June 2026; 100 req/s, 100 simulated nodes, local PostgreSQL); diurnal workload shifting cut simulated emissions by 11.41% (416 of 1,000 tasks deferred on a synthetic 24 h carbon curve, not real grid data); and a multi-objective scoring micro-benchmark, in memory, no network or database, 216k to 366k placements/sec across runs (366,387.6 RPS original run; 216,225.6 RPS re-run 2026-11-28; P95 0.008–0.020 ms). Backed by 484 passing tests in its latest clean audit run (517 total, 33 skipped; source: reports/FINAL-AUDIT-REPORT.md). Latency, carbon, and scheduler RPS measure separate layers and must not be compared directly.
- **Source:** `src/content/projects.ts:33-117`, `src/content/hero-proof.ts:18-26`, `PDF p.1` (Edge-Cloud bullet 2)
- **Receipt:** `#edge-cloud` (`Edge-Cloud Benchmarks`)

### `kb-proj-ratify`
- **Topic:** Ratify (From-Scratch Rust Raft & Consensus Implementation)
- **Text:** Ratify (`https://github.com/SumitMahajan11/Ratify`) is a from-scratch Raft consensus implementation in Rust using Tokio, tonic/gRPC, TLA+/TLC, Porcupine, and GitHub Actions. It implements leader election, log replication, joint-consensus membership changes (tests grow the cluster from 3 to 4 and back), a write-ahead log (WAL) with fsync-before-ack, and log compaction via InstallSnapshot. It is a 3-node correctness project (5 nodes in the teaching UI), not a performance benchmark.
- **Source:** `src/content/projects.ts:4-5,132-248`, `docs/10-WORLD-RAFT.md`, `PDF p.1` (Ratify bullet 1)
- **Receipt:** `#ratify` (`Ratify World`)

### `kb-proj-ratify-proofs`
- **Topic:** Ratify Verification, Tests, Bounded Model Scope & Recorded Demo
- **Text:** Ratify, a from-scratch Rust Raft consensus implementation, has 68 passing tests verified through a seeded fault-injection proxy (drop, partition, delay, reorder). Correctness is verified with bounded TLA+/TLC (0 invariant violations within 3-node checked bounds) and linearizability checkers (Porcupine plus Sumit's custom Wing & Gong checker). Bounded TLA+ model scope: 3 servers, 1 value, terms up to 3, log length up to 2, at most 2 messages in flight, 4 invariants (ElectionSafety, LogMatching, StateMachineSafety, LeaderCompleteness), and 1 property (LeaderAppendOnly); run log not committed in repo. A UCB1 fuzzer achieved +32.36% stress reward over random fault scheduling, with a terminal execution recording embedded at `#ratify-recording`.
- **Source:** `src/content/projects.ts:152-227`, `src/content/hero-proof.ts:28-35`, `PDF p.1` (Ratify bullet 2)
- **Receipt:** `#ratify-recording` (`Ratify Recording`)

### `kb-proj-iac-verifier`
- **Topic:** iac-verifier (Z3 SMT Reachability Proofs, Escalation Chains & Checkov/TFSec Gap)
- **Text:** iac-verifier (`https://github.com/SumitMahajan11/iac-verifier`) is an Infrastructure-as-Code verification tool using the Microsoft Z3 SMT solver to check Terraform IAM and network configs for security reachability proofs and proof certificates (`SAT` / `UNSAT` / `UNKNOWN`). Its auto-repair engine proposes minimal config fixes and re-verifies `UNSAT`. Its test suite has 277 tests (28 Nov 2026 pytest run in `docs/sources/z3/runs/pytest-run.txt`), and in `examples/checkov-tfsec-gap` it traces a connected 2-hop AWS IAM privilege-escalation chain (`account:111122223333` -> `jump_role` -> `target_role`) where Checkov (`CKV_AWS_61` on `jump_role`, 9 checks including `CKV_AWS_286` on `target_policy`) and TFSec (`AVD-AWS-0057` on `target_policy`) flag individual issues without reporting the connected escalation chain.
- **Source:** `src/content/projects.ts:250-354`, `src/content/z3-recorded.ts:20-40`, `src/content/hero-proof.ts:37-44`, `docs/sources/z3/runs/pytest-run.txt`, `docs/11-WORLD-Z3.md`
- **Receipt:** `#iac-verifier` (`iac-verifier World`)

### `kb-proj-iac-verifier-limits`
- **Topic:** iac-verifier Scope Limits & Fail-Closed Behavior
- **Text:** Auto-repair in iac-verifier supports AWS (Security Groups and IAM policies) and Azure NSG clouds only (not GCP resources, ARM JSON, or Azure Governance Policies), and when the solver times out it returns `UNKNOWN` and fails closed (never treated as safe). On an independent TerraGoat GCP baseline, it flagged 1 resource, missed 1 before post-hoc rule tuning, left 9 resources unmodeled, and marked all 5 resource-bearing GCP files `UNRESOLVABLE`; public IAM exposure checks are rule-based rather than formal SMT proofs.
- **Source:** `src/content/projects.ts:322-337`, `docs/sources/z3/FACTS.md:53-80`
- **Receipt:** `#iac-verifier` (`iac-verifier Limits`)

### `kb-proj-backtrace`
- **Topic:** Backtrace (Repository Reverse-Engineering Platform)
- **Text:** Backtrace (`https://github.com/SumitMahajan11/Backtrace`) is an 11-layer deterministic and AI FastAPI pipeline (Python, SQLAlchemy, Alembic, PostgreSQL/SQLite, Redis, Prometheus, Sentry, Docker) that ingests public Git repos and reconstructs build milestones via 8 language AST parsers, dependency-graph topological sorting into milestones, hybrid vector + dependency-graph RAG search, and isolated Piston sandbox execution. Includes GitHub OAuth with JWT sessions, Redis caching and rate limiting, path/input validation, auth-matrix tests, and 462 backend tests and 44 frontend tests passed in a local run (no CI log is published; Tier 3 checks structure only; behavior is verified only when real tests exist in Tiers 1–2).
- **Source:** `src/content/projects.ts:357-389`, `PDF p.1` (Backtrace)
- **Receipt:** `#sidequest-backtrace` (`Backtrace`)

### `kb-proj-reelclaim`
- **Topic:** ReelClaim (Claim-Verification API & Ledger)
- **Text:** ReelClaim (`https://github.com/SumitMahajan11/ReelClaim`) is a FastAPI + Next.js ledger (Playwright + BeautifulSoup4 crawler, YouTube Data API v3, Wayback Machine, WHOIS, PostgreSQL, Alembic, and 3-pass Gemini verification) that audits promotional claims from YouTube Shorts, Reels, and TikTok captions and assigns four discrete confidence tiers (`VERIFIED` requires non-self-attested evidence; claims backed only by the promoter's own site cannot exceed `LIKELY_TRUE`). Instagram Reels require manual caption copy-paste; YouTube Shorts use YouTube Data API v3 and caption retrieval with oEmbed/scraper fallback, plus per-client rate limiting (10 audits/hour, 429 with `Retry-After`) and 70+ tests. On the repo's 50-case labeled benchmark it scores 94.00% overall (47/50). External frontend link: `https://reelclaim-frontend.vercel.app` (availability not guaranteed). Legacy slug `Instafake` redirects to `ReelClaim`.
- **Source:** `src/content/projects.ts:441-467`, `PDF p.1` (ReelClaim)
- **Receipt:** `#sidequest-reelclaim` (`ReelClaim`)

### `kb-certifications`
- **Topic:** Verified Certifications & HackerRank Badges
- **Text:** Sumit holds certifications in Django Web Framework and Version Control (Meta via Coursera), Red Hat System Administration I (RH124) and II (RH134) for Linux administration, and verified HackerRank badges of 5 stars in Python and 4 stars in Problem Solving.
- **Source:** `PDF p.1` (CERTIFICATIONS)
- **Receipt:** `/resume/Sumit-Mahajan-Backend.pdf` (`Resume PDF`)

### `kb-portfolio-evidence`
- **Topic:** Proof Architecture, Receipts, Skills Section & Plain Version
- **Text:** This portfolio verifies every claim using linked proof artifacts, committed test results, benchmark docs, Z3/TLA+ output excerpts, and terminal recordings rather than skill percentage bars ("no skill bars or percentages, only proof"). A plain accessible text view without heavy animations lives at `/skip`, and the skills section (`#readers-record`) maps skills directly to verified projects.
- **Source:** `src/content/hero-proof.ts:3-6`, `src/content/projects.ts`, `src/app/skip/page.tsx`, `src/content/lines.ts:34`
- **Receipt:** `#readers-record` (`Evidence / Skills Section`)

### `kb-glossary-terms`
- **Topic:** Glossary — Consensus Terms
- **Text:** Consensus definitions: Raft is a method for several computers to agree on one shared log; a Node is one computer in a group; Quorum is a majority of nodes needed to elect a leader or commit an entry; TLA+ is a formal modeling language checked by a tool; Linearizability (checked by Porcupine and Wing & Gong) means reads and writes behave as if executed one at a time in one order.
- **Source:** `src/content/glossary.ts:3-33`
- **Receipt:** `#readers-record` (`Glossary / Consensus`)

### `kb-glossary-iac`
- **Topic:** Glossary — IaC & Z3 Terms
- **Text:** IaC verification definitions: Z3 / SMT decides whether logic rules can be satisfied (`SAT` path exists, `UNSAT` no path exists, `UNKNOWN` solver could not decide); Terraform describes cloud setups in files; IAM governs account permissions; Privilege escalation chains permission hops for unintended access; Checkov and TFSec are rule-by-rule setup scanners.
- **Source:** `src/content/glossary.ts:34-68`
- **Receipt:** `#readers-record` (`Glossary / IaC & Z3`)

### `kb-glossary-edge`
- **Topic:** Glossary — Edge-Cloud Terms
- **Text:** Edge-cloud definitions: P99 is the time within which 99 out of 100 requests finish; mTLS means both sides of a connection prove identity with certificates; Saga and Transactional Outbox are two ways to keep multi-step updates consistent.
- **Source:** `src/content/glossary.ts:69-84`
- **Receipt:** `#readers-record` (`Glossary / Edge-Cloud`)

### `kb-biyoo-companion`
- **Topic:** Biyoo Companion Mascot & Ask Biyoo Panel Rules
- **Text:** Biyoo is the archival companion mascot on Sumit's portfolio, guiding readers through the site and reacting to scrolling, page sections, dragging, keyboard nudges (`Shift+Arrow`), and onboarding/tour choices. Biyoo answers questions strictly from verified portfolio notes compiled from Sumit's resume, site content, and repository proof records—never fabricating outside facts.
- **Source:** `docs/07-BIYOO-PERSONALITY-AND-SOUND.md`, `src/components/biyoo/puppet/biyoo-qa-matcher.ts`
- **Receipt:** `#hero-scene` (`Identity / Hero`)

### `kb-ml-evidence`
- **Topic:** Machine Learning & AI Pipeline Evidence
- **Text:** Sumit's machine learning and AI-adjacent work is limited to Edge-Cloud Orchestrator's TensorFlow.js-assisted scheduler with rule-based fallback and ReelClaim's 3-pass Gemini-assisted claim-verification pipeline (94.00% accuracy on a 50-case labeled benchmark); he does not claim custom model-training research.
- **Source:** `src/content/projects.ts:46,451`, `PDF p.1` (Edge-Cloud Orchestrator, ReelClaim)
- **Receipt:** `#edge-cloud` (`Edge-Cloud & ReelClaim`)

### `kb-project-limits`
- **Topic:** Honest Project Limits & Weakest Parts
- **Text:** Honest limits and weakest parts across projects: Edge-Cloud Orchestrator's latency and carbon numbers come from local synthetic/simulated runs, not production traffic; Ratify is a 3-node correctness project (bounded TLA+ scope), not a performance benchmark; iac-verifier auto-repair covers AWS and Azure NSG only (not GCP or ARM JSON), fails closed as UNKNOWN on timeout, and had unmodeled/unresolvable resources on the TerraGoat GCP baseline.
- **Source:** `src/content/projects.ts:114-117,228-230,330-335`
- **Receipt:** `#iac-verifier` (`Project Limits`)

---

## Leftover Dropped Facts Log

1. **Redacted by policy (never placed in chunks; pointer to resume PDF / `#contact` on query):**
   - Personal Gmail address (`PDF p.1`).
   - Numeric CGPA `8.1 / 10` (`PDF p.1` and `src/content/identity.ts:10`).
   - Phone number & street/home address (absent from all sources; city/region `Pune, Maharashtra, India` retained).
   - Salary, freelance rates, compensation (`PDF p.1` and `src/content/*` do not publish rates).
2. **Dropped for lack of committed repository verification / unpublished status:**
   - **ReelClaim `83.33%` 3-run mean on compound deadlines** (`PDF p.1` / `README.md`): omitted because the 3-run output JSON (`deadline_3runs_result.json`) is uncommitted in `Instafake`; only the committed 50-case run (`94.00% overall`, `47/50`) is cited.
   - **Legacy ReelClaim repo slug `Instafake`** (`PDF p.1`): standardized to `ReelClaim` across all chunks (`git ls-remote` confirmed both point to commit `788482e502c2c54c455d3da34837b8d604ad4647`).
   - **Unpublished projects (`echo`, `lumina-clinical`)**: `src/content/projects.ts` (`published: false`, pending verification; absent from resume PDF).
   - **Live demo uptime claims**: Never claim any free-tier/external demo URL is currently online/up.
   - *(Retained after verification)* **GSoC 2027 (`CNCF / Kubeflow / KubeVirt`)**: explicitly stated in `src/content/identity.ts:11` and `src/content/about.ts:8`.
