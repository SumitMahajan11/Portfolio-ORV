# Final Verification Report (`main` @ `a7308f6`)

- **Branch verified**: `audit-verify-2` branched from fresh `main` (`a7308f6 Merge branch 'audit-a11y'`)
- **Source changes**: None (read-only verification; artifacts restricted to `docs/audit/verify-2/`)
- **Artifacts**:
  - Raw verification JSON: `docs/audit/verify-2/verify-raw.json`
  - Mobile Lighthouse JSON: `docs/audit/verify-2/lighthouse-mobile.json`
  - Screenshots directory: `docs/audit/verify-2/screens/`

---

## 1. Screenshots Captured (`375x812`, `390x844`, `1440x900`)

All 24 screenshots in `docs/audit/verify-2/screens/`:
- `hero-375x812.png`, `hero-390x844.png`, `hero-1440x900.png`
- `featured-375x812.png`, `featured-390x844.png`, `featured-1440x900.png`
- `other-projects-375x812.png`, `other-projects-390x844.png`, `other-projects-1440x900.png` (targeted `#side-quests`)
- `skills-375x812.png`, `skills-390x844.png`, `skills-1440x900.png`
- `about-375x812.png`, `about-390x844.png`, `about-1440x900.png`
- `contact-375x812.png`, `contact-390x844.png`, `contact-1440x900.png`
- `wanted-375x812.png`, `wanted-390x844.png`, `wanted-1440x900.png`
- `skip-375x812.png`, `skip-390x844.png`, `skip-1440x900.png`

---

## 2. Header Navigation Check (`375x812`, `390x844`, `1440x900`)

- **Single row & zero overflow**: `singleRow: true` and `scrollWidth === clientWidth === navClientWidth` on all three viewports.
- **Nav item order mismatch vs. prompt**: Header renders **`Projects, Skills, About, Contact, GitHub ↗, Resume`** (`Skills` precedes `About`), whereas prompt #2 specifies `Projects, About, Skills, Contact, GitHub, Resume` (and main page places `Skills` before `About` after `Other Projects`).

| Viewport | `scrollWidth/clientWidth` | `headerHeight` | Rendered `nav a` items & bounding boxes (`x, y, width, height, right, bottom`) |
| --- | --- | --- | --- |
| `375x812` | `375 / 375` (`nav 359/359`) | `93.6` | `Projects` (`8, 61, 52.8, 25.6, 60.8, 86.6`), `Skills` (`79.5, 61, 39.6, 25.6, 119.1, 86.6`), `About` (`137.8, 61, 33, 25.6, 170.8, 86.6`), `Contact` (`189.5, 61, 46.2, 25.6, 235.7, 86.6`), `GitHub ↗` (`254.4, 61, 54.3, 25.6, 308.7, 86.6`), `Resume` (`327.4, 61, 39.6, 25.6, 367, 86.6`) |
| `390x844` | `390 / 390` (`nav 374/374`) | `93.6` | `Projects` (`8, 61, 52.8, 25.6, 60.8, 86.6`), `Skills` (`82.5, 61, 39.6, 25.6, 122.1, 86.6`), `About` (`143.8, 61, 33, 25.6, 176.8, 86.6`), `Contact` (`198.5, 61, 46.2, 25.6, 244.7, 86.6`), `GitHub ↗` (`266.4, 61, 54.3, 25.6, 320.7, 86.6`), `Resume` (`342.4, 61, 39.6, 25.6, 382, 86.6`) |
| `1440x900` | `1440 / 1440` (`nav 390/390`) | `69` | `Projects` (`321.8, 22, 57.6, 24, 379.4, 46`), `Skills` (`399.4, 22, 43.2, 24, 442.6, 46`), `About` (`462.6, 22, 36, 24, 498.6, 46`), `Contact` (`518.6, 22, 50.4, 24, 569, 46`), `GitHub ↗` (`589, 22, 59.2, 24, 648.2, 46`), `Resume` (`668.2, 22, 43.2, 24, 711.4, 46`) |

---

## 3. Section & Card Order Check

- **Hero proof cards**:
  1. `CARBON-AWARE ROUTING — 508 ms P99 (synthetic)` (`1,000 synthetic task placements (June 2026)`)
  2. `FROM-SCRATCH RUST RAFT — 68 tests`
  3. `Z3 REACHABILITY PROOFS — 277 tests, 28 Nov 2026 run`
- **Featured Scenario cards (`#scenario-select .scenario-card-item`)**:
  1. `Edge-Cloud Orchestrator` (`edge-cloud`)
  2. `Ratify` (`raft`)
  3. `iac-verifier` (`z3`)
  4. Compact Side Quest card: `Side Quest: Backtrace` (`backtrace`)
  5. Compact Side Quest card: `Side Quest: ReelClaim` (`sidequest`)
- **Other Projects (`#side-quests article`)**:
  1. `sidequest-backtrace` (`Quest: Backtrace`)
  2. `sidequest-reelclaim` (`Quest: ReelClaim`)
- **Rendered page sections (`main section[id]`)**:
  1. `#hero-scene` (`top: 69`)
  2. `#scenario-select` (`top: 901`)
  3. `#edge-cloud` (`top: 3173`), `#ratify` (`top: 4729`), `#iac-verifier` (`top: 7992`) (interactive worlds)
  4. `#side-quests` (`top: 10732`, `Other Projects`)
  5. `#readers-record` (`top: 11532`, `The Reader's Record (Skills)`)
  6. `#about` (`top: 12332`, `About`)
  7. `#contact` (`top: 13032`, `Direct Contact`)
- **Mismatches / observations**:
  - High-level flow matches `Hero, Featured (Edge-Cloud, Ratify, iac-verifier), Other Projects, Skills, About, Contact`, with the three interactive scenario worlds between `#scenario-select` and `#side-quests`, and duplicate Side Quest teaser cards inside `#scenario-select`.
  - Skills on `main` are still the older ungrouped 7-card layout (as `audit-skills` was not merged into `main`).

---

## 4. Numbers & Claims Check (`375x812` & `1440x900`)

- **Default Edge-Cloud card** (without expanding details) shows both `"simulation"` (`"carbon simulation replays 1,000 tasks"`) and `"synthetic"` (`"1,000 synthetic HTTP tasks"`) at both `375x812` and `1440x900`.
- **Rendered DOM (after expanding details)** contains `0` `[FILL]` markers, `0` `TODO` markers, and `"4 historical"` appears nowhere in initial DOM HTML or visible text.
- **Note on Biyoo JS / KB on `main`**: `src/components/biyoo/biyooLines.ts:96,282`, `src/content/biyoo-chunks.json:101`, and `src/content/biyoo-kb.json:130` still contain `"4 historical"` on `main` (triggerable via Biyoo Ratify commentary / Q&A). Also `/skip` (`src/app/skip/page.tsx:84-91`) still displays `CGPA: 8.1` (`src/content/identity.ts:10`).

| Value | Rendered snippet(s) | Source file & line(s) |
| --- | --- | --- |
| `277` | `"277 tests, 28 Nov 2026 run"`, `"Test suite: 277 tests, 28 Nov 2026 run."` | `src/content/hero-proof.ts:40`; `src/content/z3-recorded.ts:21,23-25,37`; `src/content/projects.ts:308` |
| `68` | `"68 tests"`, `"Tests & fault injection: 68 passing tests across a 3-node cluster..."` | `src/content/hero-proof.ts:31`; `src/content/projects.ts:155,211` |
| `508` | `"508 ms P99 (synthetic)"`, `"Local synthetic benchmark: ... P99 508 ms, avg 261 ms (June 2026)."` | `src/content/hero-proof.ts:22`; `src/content/projects.ts:36,89,111`; `src/lib/worlds/edge-cloud-data.ts:245` |
| `261` | `"...P99 508 ms, avg 261 ms (June 2026)."` | `src/content/projects.ts:36` |
| `11.41` | `"Simulation result: 11.41% less carbon (416 of 1,000 tasks deferred) on a synthetic 24 h carbon curve..."` | `src/content/projects.ts:52,95,97,111`; `src/lib/worlds/edge-cloud-data.ts:246` |

---

## 5. Fixed-Overlay Overlap Check (`375x812` & `390x844`, With & Without Sound Toast)

Key findings (full raw bounding-box dataset in `verify-raw.json`):
- **Critical mobile link/button overlap at `featured_iac_links_bottom`** (when `Explore Scenario: iac-verifier` button / `5. Links` block sits in the bottom band):
  - `without_toast` (`375x812` & `390x844`): **`biyoo-puppet`** overlaps **`H4 "5. Links"`** (`752 px²`) and **`A "Explore Scenario: iac-verifier"`** (`757 px²` at 375 / `738 px²` at 390).
  - `with_toast` (`375x812` & `390x844`): **`sound-toast`** overlaps **`A "Source↗"`** (`774 px²` at 375 / `749 px²` at 390), **`A "Proof↗"`** (`687 px²` at 375 / `665 px²` at 390), and **`H4 "5. Links"`** (`699 px²` at 375 / `771 px²` at 390); **`biyoo-puppet`** and **`biyoo-tap-hint`** overlap **`A "Explore Scenario: iac-verifier"`** (`1133 px²` and `2283 px²` at 375; `1114 px²` at 390).
- **Interactive link overlap in `Other Projects` at `390x844`**:
  - `with_toast` (`other_projects_start`): **`sound-toast`** overlaps **`A "Source↗"`** (`Backtrace`, `1280 px²`).
  - Both `with_toast` & `without_toast` (`other_projects_bottom`): sticky **`header`** overlaps **`A "Source↗"`** (`Backtrace`, `454 px²`).
- **Dismiss constellation button (`[data-constellation-overlay]` close button)** sits under the fixed **`header`** (`243 px²` overlap) in almost every state at both `375x812` and `390x844`.
- **`/wanted` bottom**: **0 overlaps** at both `375x812` and `390x844` (with and without sound toast), although visually `Biyoo` touches/grazes the right tail of `"GSoC 2027 (CNCF / Kubeflow / KubeVirt)"` at `375x812` as seen in `wanted-375x812.png`.
- **Ask Biyoo modal at `375x812`**: `modalFound: true`, `341.9 x 390.6` (`left: 20.1, top: 319.7, right: 362.1, bottom: 710.3`), `fitsViewportWidth: true`, `fitsViewportHeight: true`, `inputFound: true` (`textarea[data-testid="biyoo-qa-input"]`), `inputScrollWidth === inputClientWidth === 271`, `placeholderClipped: false`, `hasHorizontalScrollbar: false`.

---

## 6. Edge-Cloud Diagram Interaction (`EdgeCloudNetwork`)

Comparison of current `main` (`a7308f6`) vs. pre-`audit-a11y` (`230c0cc~1`):
- **Architectural change (`230c0cc`)**: Removed focusable `<g tabIndex={0} role="button" onKeyDown={Enter|Space}>` from inside `<svg>` (which now has `aria-hidden="true"` inside a `role="region"` wrapper) and rendered decoupled native `<button type="button">` overlays positioned over each node; added `tabIndex={0}` to `<ol aria-label="Task pipeline">`.
- **`1440x900` hover (`Solar edge`)**: Opens `[role="tooltip"]` (`[LOW CARBON]\nSolar edge\nDaytime solar node...`, `left: 684, top: 414, width: 230, height: 196.9`).
- **`1440x900` click (`Solar edge`)**: Tooltip remains open and focus moves cleanly onto `<button aria-label="Solar edge LOW CARBON: ...">`.
- **`1440x900` keyboard `Tab` + `Enter`**: `Tab` from pipeline lands on `BUTTON` (`"Edge Ingress: Where a task enters..."`), `onFocus` opens `[EDGE]\nEdge Ingress` tooltip, and pressing `Enter` keeps focus on that `<button>` with the tooltip open (`foundNodeViaTab: true`, focus preserved).
- **`375x812` touch emulation (`tap()` on `Solar edge`)**: Tap opens `[role="tooltip"]` and moves focus to `BUTTON`, **but** the tooltip's `rect` (`left: 212, right: 442` inside `min-w-[600px]`) overflows/clips beyond the `375px` viewport right edge.

---

## 7. Link Integrity Audit

- **Internal links** (`/`, `/#about`, `/#contact`, `/#ratify-recording`, `/#readers-record`, `/#scenario-select`, `/skip`): All **HTTP `200`** (`text/html; charset=utf-8`).
- **Resume PDF** (`/resume/Sumit-Mahajan-Backend.pdf`): **HTTP `200`**, `Content-Type: application/pdf`.
- **External GitHub / Vercel links**:
  - Live demos: `edge-cloud-orchestrator-web-swart.vercel.app` (`200`), `reelclaim-frontend.vercel.app` (`200`).
  - GitHub repos/proofs: `github.com/SumitMahajan11`, `Backtrace`, `Edge-Cloud-Orchestrator`, `Ratify`, `ReelClaim`, `iac-verifier`, `checkov-tfsec-gap`, `outputs`, `RaftCore.tla`, `RaftCore.cfg`, `scheduling-latency-20260619.json`, `scheduling-latency.ts`, `carbon-benchmark-20260728.json`, `carbon-benchmark-session-20261128.txt`, `docs/benchmarks` returned **HTTP `200`** on first pass.
  - Initially rate-limited (`429`) on rapid sequential pass, then verified **HTTP `200`** on spaced retry: `carbon-benchmark.ts`, `docs/benchmarks/README.md`, `pytest-run.txt`.
  - Render hosts: None rendered in current link set on `main`.
- **LinkedIn** (`https://www.linkedin.com/in/sumit-mahajan-142903324`): HTTP `999` — **bot-blocked, verify manually**.

---

## 8. `axe-core` & First 25 Tab Stops

- **`/wanted`**: `0` violations at `375x812` (`39` passes) and `1440x900` (`40` passes).
- **`/skip`**: `0` violations at `375x812` (`37` passes) and `1440x900` (`38` passes).
- **`/`**: **`1` serious `color-contrast` violation** at both `375x812` (`47` passes) and `1440x900` (`47` passes):
  - `<span class="font-mono text-[11px] text-mist/70 uppercase tracking-widest">[SIDE_QUESTS]</span>` — measured contrast `4.44:1` (`#6e7788` on `#07080b`, `11px`) vs. required `4.5:1`.
- **First 25 Tab stops (`1440x900` on `/`)**:
  1. `A` `Skip to main content →` (`#main-content`)
  2. `A` `SUMIT MAHAJAN` (`/`)
  3–8. Header nav links: `Projects`, `Skills`, `About`, `Contact`, `GitHub ↗`, `Resume`
  9–12. Header controls: `BUTTON` `Full`, `BUTTON` `Light`, `BUTTON` `Sound Off (Click to turn on)`, `A` `Skip →` (`/skip`)
  13–15. Hero CTAs: `View Projects`, `Download Resume`, `Contact Me`
  16–21. Hero proof cards & inline proof links (`Carbon-Aware Routing`, `Benchmark ↗`, `From-scratch Rust Raft`, `Recording ↓`, `Z3 Reachability Proofs`, `pytest-run.txt ↗`)
  22. `DIV[role="article"]` `Scenario: Edge-Cloud Orchestrator`
  23–25. First 3 proof links inside `Edge-Cloud Orchestrator` (`Latency JSON ↗`, `scheduling-latency.ts ↗`, `Carbon JSON ↗`)

---

## 9. Contact Form (`src/components/finale/ContactForm.tsx` & `src/app/api/contact/route.ts`) — Read-Only Manual Test Steps

1. Navigate to `/#contact` on a deployment where server env vars `RESEND_API_KEY` and `CONTACT_TO_EMAIL` are configured (otherwise `/api/contact` returns HTTP `500` `"Contact delivery is currently unavailable..."`).
2. **Wait at least 4 seconds after the form mounts** before submitting (`mountTimeRef.current` is recorded at mount; `/api/contact` silently returns `{ success: true }` without emailing if `durationMs < 3000`).
3. Fill:
   - `YOUR NAME` (`1–80` chars)
   - `YOUR EMAIL` (valid email format, `<= 120` chars)
   - `YOUR MESSAGE` (`10–2000` chars)
4. Ensure hidden honeypot input `id="company"` (`tabIndex={-1}`) stays empty.
5. Click **SEND** (`<= 5` submissions per 10 minutes per IP to avoid HTTP `429` rate limit).
6. Verify POST `/api/contact` returns HTTP `200` and the UI switches to `"Message sent. The story continues."`

---

## 10. Mobile Lighthouse Performance (`/`, Production Build)

| Metric | Value | Score | Note / Comparison |
| --- | --- | --- | --- |
| **Performance** | **`69 / 100`** | `0.69` | Dragged down primarily by TBT (`2,470 ms`) |
| **FCP** | **`1.2 s`** (`1236.1 ms`) | `0.99` | Fast initial render |
| **LCP** | **`1.2 s`** (`1236.1 ms`) | `1.00` | Improved well below `3.0 s` target (vs. earlier ~`4.0 s` note) |
| **CLS** | **`0`** | `1.00` | No layout shift |
| **TBT** | **`2,470 ms`** (`2466.9 ms`) | `0.04` | Heavy main-thread JS evaluation (`1,726 ms`) & style/layout (`1,510 ms`) |
| **Speed Index / TTI** | `4.1 s` / `6.3 s` | `0.79` / `0.60` | — |

---

## Issue Summary Table

| Issue | Severity | Evidence | Suggested fix |
| --- | --- | --- | --- |
| Mobile overlays cover `iac-verifier` `5. Links` / `Explore` and `Backtrace` `Source↗` | High | `verify-raw.json` (`overlaps`): at `375x812` & `390x844` `featured_iac_links_bottom`, `sound-toast` overlaps `Source↗`/`Proof↗` (`665–774 px²`) and `biyoo-puppet` overlaps `Explore Scenario: iac-verifier` (`738–1133 px²`); at `390x844` `other_projects_start`, `sound-toast` overlaps `Backtrace` `Source↗` (`1280 px²`) | Offset/dock `biyoo-puppet` and auto-hide/reposition `#sound-permission-prompt` when viewport intersects `[data-project-actions]` or `#side-quests` links, and add extra bottom padding on mobile cards |
| `axe-core` `color-contrast` violation on `[SIDE_QUESTS]` kicker | Medium | `verify-raw.json` (`axe`): `/` fails at `375` & `1440` (`4.44:1` for `.text-mist/70`, `#6e7788` on `#07080b`, `11px`, needs `>= 4.5:1`) | Raise `[SIDE_QUESTS]` text class from `text-mist/70` to `text-mist/80` or `text-mist` |
| Mobile Lighthouse Performance `69/100` due to `2,470 ms` TBT | Medium | `lighthouse-mobile.json`: LCP `1.2 s` (`1.00`), CLS `0`, but TBT `2,470 ms` (`mainthread`: `2,962 ms` other, `1,726 ms` scriptEvaluation, `1,510 ms` styleLayout; chunk `41c3808a7as1l.js` `2,266 ms`) | Defer/idle-load non-critical Biyoo Q&A / heavy client animations after hydration and reduce layout thrashing from scroll listeners |
| Constellation broadcast dismiss button overlaps sticky `<header>` on mobile | Medium | `overlaps`: `header` overlaps `Dismiss constellation comment` (`243 px²`) across `/` states at `375x812` & `390x844` (visible in `hero-375x812.png`) | Increase top offset of `[data-constellation-overlay]` on mobile below `header` height (`> 94px`) |
| Edge-Cloud diagram tooltip clips past `375px` viewport on tap | Low-Med | `edgeCloudDiagramInteraction.mobile_375_touch`: `tooltipRect` `{ left: 212, right: 442 }` overflows `375px` width | Clamp tooltip `lx` against the visible scroll container viewport or render node details in an inline responsive panel below the SVG on `< 640px` |
| Header nav order & prompt/content inconsistencies (`audit-skills` unmerged on `main`) | Low | Header nav renders `Projects, Skills, About, Contact` vs prompt `Projects, About, Skills, Contact`; `"4 historical"` still in `biyooLines.ts:282`, `biyoo-chunks.json:101`, `biyoo-kb.json:130`; `/skip` still shows `CGPA: 8.1`; Skills ungrouped on `main` | Merge `audit-skills` after fixing overlap & contrast items, align header nav order if desired, and remove `CGPA` on `/skip` |

## Top 3 Issues

1. **Mobile overlay collisions on project action links (`featured_iac_links_bottom` & `other_projects_start`)** — `biyoo-puppet`, `biyoo-tap-hint`, and `#sound-permission-prompt` directly cover `Explore Scenario: iac-verifier`, `Source↗`, and `Proof↗` at `375x812` and `390x844`.
2. **Serious `axe-core` contrast failure on `/` (`[SIDE_QUESTS]` = `4.44:1`)** — Single remaining WCAG AA violation preventing a clean 0-violation scan across `/`, `/wanted`, and `/skip`.
3. **High Mobile TBT (`2,470 ms`) capping Lighthouse Performance at `69/100`** — Even though LCP improved to `1.2 s` and CLS is `0`, main-thread script evaluation & layout keep mobile interactivity (`6.3 s`) sluggish.
