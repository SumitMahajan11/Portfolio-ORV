# Automation & Verification Scripts

This directory contains standalone, zero-external-dependency Node.js and TypeScript verification tools used during development, performance benchmarking, accessibility audits, and security validation.

---

## Content & Integrity Verification

- **`check-content.ts`**: Validates content rules in `src/content/` against `/docs/03-CONTENT-BIBLE.md`.
  - Usage: `npm run check:content` (warn mode) or `npm run check:content -- --strict` (zero-tolerance mode).
  - Checks: No banned buzzwords, verified flagship claims, mandatory skill proof links, and no rating bars.

- **`truth-audit-extract.mjs`**: Launches a production server (`next start`) and captures every user-visible string, metadata tag, OpenGraph attribute, JSON-LD schema, and image alt text across `/`, `/skip`, `/wanted`, and `/true-ending` via Chrome DevTools Protocol (CDP).

- **`analyze-truth-audit.mjs`**: Analyzes the extracted production text against `/docs/03-CONTENT-BIBLE.md`. Verifies zero occurrences of banned terms (`throughput`, `latency`, `production-ready`, `lorem`, `[FILL]`) and confirms the presence of the mandatory Ratify limitation notice.

---

## Security, Hygiene & PII Scanners

- **`scan-git-history.mjs`**: Scans the entire git patch history (`git log -p`) and object database (`git rev-list`) for leaked personal email addresses, phone numbers, API keys (AWS, Resend, GitHub PATs), private keys, and binary files.

- **`audit-pii-secrets.mjs`**: Static scanner checking source code, public files, and build outputs for un-redacted contact information and leaked secrets.

- **`verify-bundle-privacy.mjs`**: Validates that production bundles do not leak private environment variables or server-only code.

---

## Accessibility & Cross-Browser Verification

- **`run-a11y-audit.mjs`**: Injects `axe-core` via CDP and executes official Lighthouse Accessibility CLI audits on production pages. Confirms 0 WCAG violations and generates accessibility scorecards.

- **`audit-safari.mjs`**: Scans the codebase for iOS/macOS Safari-specific risks (e.g. `svh`/`dvh` fallbacks, `backdrop-filter` prefixes, `playsInline` on video/audio, and modern API support).

- **`verify-p4-2.mjs`**: Automated cross-browser and responsive viewport matrix test across desktop and mobile viewports (360x740, 390x844, 768x1024, 1440x900, 1920x1080).

---

## Performance & Optimization Benchmarks

- **`run-lighthouse-audits.mjs`**: Executes automated mobile Lighthouse performance audits (3x median) and calculates LCP, CLS, and TBT.

- **`p4-1-measure.mjs` & `p4-1-measure-postfix.mjs`**: Captures CDP FPS scroll-scrub traces under 4x CPU throttle and evaluates frame duration over 20ms across hero stages and worlds.

- **`analyze-bundles.mjs`**: Inspects `.next/static/chunks` to compute transferred JS and disk gzipped weight against the 200KB initial load budget.

---

## Phase Verification Gates

- **`verify-p1-9.mjs`**: Phase 1 gate verification script (Scrub physics, reverse scrubbing, Biyoo interactions).
- **`verify-p2-8.mjs`**: Phase 2 gate verification script (Worlds, diagrams, disclaimers, proof panels).
- **`verify-p3-8.mjs`**: Phase 3 gate verification script (Finale, contact form, sound permission prompt).
- **`verify-p4-3.mjs`**: Phase 4 SEO, OpenGraph image, robots.txt, and sitemap.xml validator.

---

## Biyoo Brain, Drag & Mood Verification (`scripts/biyoo-verify/`)

Start a dev server (`npx next dev -p 3099`) for `/biyoo-test` and a production server (`npm run build && npx next start -p 3098`), then run: `python scripts/biyoo-verify/verify_biyoo_brain.py http://localhost:3098`, `python scripts/biyoo-verify/verify_restored_behaviours.py http://localhost:3098`, `python scripts/biyoo-verify/verify_brain_v1_regression.py http://localhost:3099 http://localhost:3098`, `python scripts/biyoo-verify/verify_biyoo_drag.py http://localhost:3099 http://localhost:3098`, `python scripts/biyoo-verify/verify_qa_redesign.py http://localhost:3098`, `python scripts/biyoo-verify/verify_onboarding_memory.py http://localhost:3098`, `python scripts/biyoo-verify/verify_discoverability_fixes.py http://localhost:3098`, and `python scripts/biyoo-verify/verify_rag_engine.py http://localhost:3098`.

## Biyoo Grounded RAG Build, Leak & Eval Scripts

- **`build-biyoo-chunks.mjs`**: Builds grounded `src/content/biyoo-chunks.json` from `docs/kb-sources/resume.md` cross-checked against `src/content/*` and committed proof docs.
- **`check_rag_leak.mjs`**: Strict leak checker verifying 0 n-gram/substring collisions between `scripts/held_out_rag_60.json` and `src/content/biyoo-chunks.json` (exits `1` on any collision).
- **`eval_rag_held_out.mjs`**: Evaluates BM25 retrieval (and optional `--with-embeddings` comparison) across the 60-question held-out set (`in_scope`, `off_topic`, `adversarial`, `missing_in_kb`).

