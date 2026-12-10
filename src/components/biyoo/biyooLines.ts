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
  | 'wake'
  | 'lateNight'
  | 'returnVisitor'
  | 'fastScroll'
  | 'linger'
  | 'cursorStill'
  | 'tabReturn'
  | 'grabConfused'
  | 'grabAnnoyed'
  | 'grabDeadpan'
  | 'grabFedUp'
  | 'grabSuspicious'
  | 'dropSettle'
  | 'dropEdge'
  | 'dropHeroName'
  | 'dropProject_edge-cloud'
  | 'dropProject_ratify'
  | 'dropProject_iac-verifier'
  | 'dropProject_backtrace'
  | 'dropProject_reelclaim'
  | 'intentPrompt'
  | 'recruiterOffer'
  | 'engineerOffer'
  | 'justLookingAck'
  | 'tourStep_edge-cloud'
  | 'tourStep_ratify'
  | 'tourStep_iac-verifier'
  | 'tourStep_contact'
  | 'tourFinishedProud'
  | 'proofOpenedProud'
  | 'memorySkipped_edge-cloud'
  | 'memorySkipped_ratify'
  | 'memorySkipped_iac-verifier'
  | 'memoryViewedAll'
  | 'showMePointing'
  | 'easterEgg7Clicks'
  | 'easterEggKonami'
  | 'doubleTapReminder';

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
  // Claims: Z3 SMT reachability proofs; 277 tests (28 Nov 2026 run); 2-hop escalation path Checkov & TFSec do not link; UNKNOWN fails closed
  'iac-verifier': [
    'Z3 proved the 2-hop escalation path; Checkov and TFSec only flagged single-block issues.',
    '277 tests (28 Nov 2026 run). Unknowns always fail closed.',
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
    'Ooh! Need a guide through the archive?',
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
    'Oh! You startled me!',
    'Whoa! Awake! Where did we leave off?',
    "Ah! I wasn't sleeping, just resting my eyes!",
  ],

  // Late-night greeting (00:00-04:59)
  lateNight: [
    'Still awake in the archive? Even the stars are yawning.',
    'Past midnight, reader... why are we both still up?',
    'Quiet hours on the wall. Read slow, rest soon.',
  ],

  // Return visitor greeting (localStorage visit count >= 2)
  returnVisitor: [
    'Back again, reader? The story remembered your place.',
    'Another visit! Welcome back to the archive.',
    'Back for more? You really like checking the receipts.',
  ],

  // Fast scroll (>3000px/s sustained 400ms)
  fastScroll: [
    "Whoa — slow down, the story isn't running away!",
    'Scrolling past whole chapters at light speed?!',
    "Careful, reader — you'll blur the footnotes!",
  ],

  // Linger (>50% [data-biyoo-linger] in view for 10s without scroll)
  linger: [
    'Reading this part closely, huh?',
    'Something in this section caught your eye...',
    'Taking your time with the proof — I like that.',
  ],

  // Cursor still (2.5s over [data-biyoo-point])
  cursorStill: [
    "That one's good — want a closer look?",
    'Hovering right there... thinking of clicking?',
    'Ooh, that link leads somewhere worth checking.',
  ],

  // Return from tab-away
  tabReturn: [
    'Oh! You came back to the channel!',
    'Welcome back — I saved your spot in the story.',
    'There you are! Ready to keep reading?',
  ],

  // Grab 1: confused / dizzy
  grabConfused: [
    'Whoa — hey! Where are we going?',
    'Ack! I am not a cursor!',
    'Hold on — my feet are dangling!',
  ],

  // Grab 2: annoyed
  grabAnnoyed: [
    'Hey! Watch the horns.',
    'Excuse me, I was guarding that corner.',
    'Hands off the fluff, reader.',
  ],

  // Grab 3-4: deadpan-annoyed
  grabDeadpan: [
    '...Seriously? Again?',
    'Yes, very funny. Put me down.',
    'I have a whole archive to watch, you know.',
  ],

  // Grab 5+: fed up
  grabFedUp: [
    'I live here, you know.',
  ],

  // Re-grab within 3s of drop: suspicious
  grabSuspicious: [
    'Wait — you just put me down. What are you up to?',
    'Hold on... why are you picking me right back up?',
    'Suspicious. Very suspicious, reader.',
  ],

  // On drop settle (~1s after dizzy): done fooling around?
  dropSettle: [
    'Done fooling around?',
    'Finished tossing me around the channel?',
    'Are we done with the turbulence now?',
  ],

  // Dropped partially off-screen edge -> embarrassed
  dropEdge: [
    'W-whoa! Almost fell off the edge of the screen!',
    'Hey, don’t shove me out of the viewport!',
    'That was way too close to the margin...',
  ],

  // Dropped on hero name -> worried
  dropHeroName: [
    'Careful — don’t squish Sumit’s name!',
    'Uh oh, am I blocking the headline?',
    'Let’s not sit right on top of the author’s name.',
  ],

  // Dropped on Edge-Cloud Orchestrator (claims strictly from projects.ts / hero-proof.ts)
  'dropProject_edge-cloud': [
    '416 tasks shifted to clean energy windows for an 11.41% carbon cut — I could schedule clouds in my sleep.',
    '508 ms P99 across 1,000 simulated placements. Pretty quick, even by constellation standards.',
    'Saga and Transactional Outbox keeping every step honest — obviously I approve.',
  ],

  // Dropped on Ratify (claims strictly from projects.ts / hero-proof.ts)
  'dropProject_ratify': [
    'From-scratch Rust Raft, 68 tests passing, and TLA+ found zero invariant breaks. Beat that.',
    'Two linearizability checkers on 3 nodes and 4 historical bug classes caught — zero drift on my watch.',
    '+32.36% stress reward with a UCB1 fuzzer over random. Even broken nodes can’t hide from this.',
  ],

  // Dropped on iac-verifier (claims strictly from projects.ts / hero-proof.ts)
  'dropProject_iac-verifier': [
    'Checkov and TFSec flagged single-block trust/wildcard issues, not the 2-hop path — Z3 connected it.',
    '277 tests (28 Nov 2026 run) and UNKNOWN always fails closed. Math beats guesswork every single time.',
    'Proved with Z3, auto-repaired, and re-verified UNSAT. You’re welcome.',
  ],

  // Dropped on Backtrace (claims strictly from projects.ts)
  'dropProject_backtrace': [
    '11 layers from ASTs and dependency graphs to build milestones — nothing in a repo hides from me.',
    'Turns a messy public repo into step-by-step milestones. Pretty clever, huh?',
  ],

  // Dropped on ReelClaim (claims strictly from projects.ts)
  'dropProject_reelclaim': [
    'Shorts and Reels checked against site terms, Wayback history, and WHOIS — hype doesn’t stand a chance.',
    'Every promotional claim gets a confidence tier backed by receipts. Try bluffing past that.',
  ],

  // First-visit ~6s hero onboarding prompt + greeting
  intentPrompt: [
    "Hi, reader — welcome! Who's visiting?",
  ],

  // Recruiter offer -> 60-second flagship tour + resume + contact
  recruiterOffer: [
    'Want a 60-second tour of all 3 flagships, resume & contact?',
  ],

  // Engineer offer -> raw proof, benchmark & repo links
  engineerOffer: [
    'Here are the raw repos, 508 ms benchmark & TLA+/Z3 proofs:',
  ],

  // Just looking acknowledgement
  justLookingAck: [
    'Got it — browse at your own pace. Click me anytime.',
  ],

  // Guided 60-second recruiter tour (steps 1-4; strictly verified facts from hero-proof.ts / projects.ts)
  'tourStep_edge-cloud': [
    'Edge-Cloud: 508 ms P99 across 1,000 simulated placements and 11.41% carbon cut.',
  ],
  'tourStep_ratify': [
    'Ratify: from-scratch Rust Raft — 68 passing tests and TLA+ model checked.',
  ],
  'tourStep_iac-verifier': [
    'iac-verifier: 277 tests (28 Nov 2026 run) with Z3 proofs — traces a 2-hop IAM chain Checkov and TFSec do not link.',
  ],
  'tourStep_contact': [
    'Done! Grab Sumit’s backend resume PDF or send a note right here.',
  ],

  // Proud mood reactions (tour finished or proof/repo link opened)
  tourFinishedProud: [
    'Tour complete! Every claim here has a receipt to back it up.',
    'Finished the walkthrough — all 3 flagships verified in the archive.',
  ],
  proofOpenedProud: [
    'Checking the primary source yourself — I respect that.',
    'Nothing hidden behind buzzwords. Enjoy the raw proof!',
    'Look closely at those receipts — built and verified from scratch.',
  ],

  // Local visit-memory callouts (max 2 per visit, never repeated)
  'memorySkipped_edge-cloud': [
    'You skipped Edge-Cloud — 416 tasks shifted cut carbon by 11.41%.',
  ],
  'memorySkipped_ratify': [
    'You skipped Raft, the one with the TLA+ proof.',
  ],
  'memorySkipped_iac-verifier': [
    'You skipped iac-verifier — Z3 connected a 2-hop escalation path single-block scanners did not link.',
  ],
  memoryViewedAll: [
    'You inspected all 3 flagships — ready for the resume or contact?',
  ],

  // Guided pointing from Ask Biyoo ("Show me ->")
  showMePointing: [
    'Right over here — follow the proof.',
    'Here in the archive — take a look.',
    'Pointing right at the receipt for you.',
  ],

  // Easter egg 1: 7 rapid clicks
  easterEgg7Clicks: [
    'Seven pokes already?! Okay, okay — I am awake!',
    'Whoa, slow down! Seven clicks is basically a constellation summon.',
  ],

  // Easter egg 2: Konami code
  easterEggKonami: [
    '[SECRET SCENARIO UNLOCKED] Extra fluff, zero cheat codes in prod.',
    'Up-up-down-down? Nice try — only verified proofs here, reader.',
  ],

  // Mobile idle double-tap reminder (~45s, max 2 per visit until opened)
  doubleTapReminder: [
    'Double-tap me to ask',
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
