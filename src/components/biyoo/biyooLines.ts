/**
 * Biyoo Speech Lines (Single Source of Truth)
 *
 * All Biyoo speech lines live in this file:
 * - 2-3 variants per section and event
 * - Story voice (Dokja / Dokkaebi Archive companion)
 * - Every factual claim matches verified repo content in:
 *   - src/content/projects.ts
 *   - src/content/hero-proof.ts
 *   - src/content/identity.ts
 *   - src/content/skills.ts
 *   - src/content/z3-recorded.ts
 *   - src/components/finale/FinaleSection.tsx
 */

export type BiyooSectionId =
  | 'hero'
  | 'scenarios'
  | 'edge-cloud'
  | 'ratify'
  | 'iac-verifier'
  | 'side-quests'
  | 'skills'
  | 'contact';

export type BiyooLineKey =
  | BiyooSectionId
  | 'click'
  | 'scrollBottom'
  | 'returnTop'
  | 'idleCurious'
  | 'idleSleepy'
  | 'wake';

export const BIYOO_LINES: Record<BiyooLineKey, readonly string[]> = {
  // Hero (#hero-scene)
  hero: [
    'A new Reader enters the channel. Follow the proof.',
    'Three systems, real receipts. Pick any thread.',
    "Sumit's archive is open. Every claim has a source.",
  ],

  // Scenario Select (#scenario-select)
  scenarios: [
    'Three main scenarios waiting. Which world first?',
    'Every scenario here was built and checked.',
    "Pick a scenario. I'll keep watch from the corner.",
  ],

  // Project 1: Edge-Cloud Orchestrator (#edge-cloud)
  // Claims: 416 tasks deferred -> 11.41% carbon cut; 508 ms P99 across 1,000 simulated placements; Saga & Transactional Outbox
  'edge-cloud': [
    '416 tasks shifted to cleaner hours — 11.41% less carbon.',
    '508 ms P99 across 1,000 simulated placements.',
    'Saga and Transactional Outbox keep every task honest.',
  ],

  // Project 2: Ratify (#ratify)
  // Claims: From-scratch Rust Raft; 68 tests; TLA+ checked; 4 historical bug classes; Porcupine + Wing & Gong on 3 nodes
  ratify: [
    'Rust Raft from scratch. 68 tests and TLA+ checked.',
    'Four historical consensus bugs caught and reproduced.',
    'Two linearizability checkers — 3 nodes, zero drift.',
  ],

  // Project 3: iac-verifier (#iac-verifier)
  // Claims: Z3 SMT reachability proofs; 277 tests; 2-hop escalation path missed by Checkov & TFSec; UNKNOWN fails closed
  'iac-verifier': [
    'Z3 proved the 2-hop escalation path Checkov missed.',
    '277 tests passing. Unknowns always fail closed.',
    'UNSAT means safe. No guessing, just math.',
  ],

  // Side Quests (#side-quests: Backtrace 11-layer pipeline; ReelClaim audits Shorts/Reels)
  'side-quests': [
    'Side quests: Backtrace maps repo builds in 11 layers.',
    'ReelClaim checks Shorts and Reels against real receipts.',
    'Smaller expeditions, same rule: show the evidence.',
  ],

  // Skills / Reader's Record (#readers-record)
  // Claims: No bars/percentages; Rust, TLA+, Z3, Terraform tied to proof projects
  skills: [
    'No skill bars or percentages here. Only receipts.',
    'Rust, TLA+, Z3, Terraform — each tied to a project.',
    "The Reader's Record keeps only what can be proven.",
  ],

  // Contact / Finale (#contact)
  // Claims: "The last page is a door, not a wall." + GSoC 2027 target
  contact: [
    'The last page is a door, not a wall. Say hello?',
    "Sumit's targeting GSoC 2027 in cloud-native infra.",
    'End of the chapter — send a note to start the next.',
  ],

  // Click reaction
  click: [
    'Biyoo! Need a guide through the archive?',
    'Poke registered. Ask me about any scenario.',
    'Listening! Pick a question or tap a card.',
  ],

  // Scroll-to-bottom reaction
  scrollBottom: [
    'Whoa — all the way to the epilogue already?',
    'Straight to the final page? The door is open.',
    'Fast reader! Everything in between has receipts too.',
  ],

  // Return-to-top reaction
  returnTop: [
    'Back to chapter one! Ready for another pass?',
    'Returned to the prologue. Good to see you again.',
    'Top of the scroll — pick a different scenario?',
  ],

  // Idle ladder: 20s notice -> curious
  idleCurious: [
    'Still reading, or lost in thought?',
    'Twenty seconds quiet... did a constellation freeze?',
    "Hey — I'm still watching the page with you.",
  ],

  // Idle ladder: 45s -> sleepy
  idleSleepy: [
    'Getting sleepy... the stars are humming...',
    'Yawn... forty-five seconds without a scroll...',
    'My eyelids are getting heavy, reader...',
  ],

  // Wake-up from sleep -> surprised
  wake: [
    'Biyoo?! Oh! You startled me!',
    'Whoa! Awake! Where did we leave off?',
    "Ah! I wasn't sleeping, just resting my eyes!",
  ],
};

/**
 * Picks a variant for a given key without repeating the previous variant index.
 */
export function pickBiyooLine(
  key: BiyooLineKey,
  lastVariantByKey: Partial<Record<BiyooLineKey, number>>
): { line: string; nextIndex: number } {
  const variants = BIYOO_LINES[key];
  const prev = lastVariantByKey[key];
  let idx = 0;
  if (variants.length > 1) {
    idx = prev === undefined ? 0 : (prev + 1) % variants.length;
  }
  return { line: variants[idx], nextIndex: idx };
}
