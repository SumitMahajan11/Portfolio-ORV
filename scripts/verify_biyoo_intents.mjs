import assert from 'node:assert/strict';
import {
  cleanAndTokenize,
  normalizeToken,
  searchBiyooKb,
} from '../src/components/biyoo/puppet/biyoo-qa-matcher.ts';

// Fresh paraphrases (>= 6 per documented intent family; distinct from DEV15 and held_out_rag_60)
const INTENT_UNIT_TESTS = [
  {
    intent: 'overview-builds',
    expectedChunkId: 'kb-summary-flagship-projects',
    mustMatchRegex: /Edge-Cloud Orchestrator.*Ratify.*iac-verifier/i,
    paraphrases: [
      'What systems does Sumit build?',
      'What kind of software has Sumit shipped?',
      'Give me an overview of his systems.',
      'What has Sumit created across this portfolio?',
      'What are Sumit’s flagship builds?',
      'What type of projects did Sumit work on?',
    ],
  },
  {
    intent: 'recommend-start-project',
    expectedChunkId: 'kb-summary-flagship-projects',
    mustMatchRegex: /Start with Edge-Cloud Orchestrator/i,
    paraphrases: [
      'Which project should I inspect first?',
      'Where should I begin exploring his systems?',
      'What is his standout project on this site?',
      'Which project do you recommend checking first?',
      'What is the strongest build Sumit has shipped?',
      'Which of his systems should I open first?',
    ],
  },
  {
    intent: 'availability-internships',
    expectedChunkId: 'kb-availability-internships',
    mustMatchRegex: /March 2028.*contact form/i,
    paraphrases: [
      'Is Sumit open to engineering internships?',
      'Is he currently looking for internship roles?',
      'Is Sumit available for full-time work or internships?',
      'Is he open to joining as an intern?',
      'When is Sumit available to start work?',
      'What internships is Sumit targeting?',
    ],
  },
  {
    intent: 'skill-yes-no (positive)',
    expectedChunkId: 'kb-proj-edge-cloud',
    mustMatchRegex: /^Yes:\s+Kafka\s+appears\s+in\s+/i,
    paraphrases: [
      'Does Sumit use Kafka?',
      'Has he worked with Kafka?',
      'Is Sumit familiar with Kafka?',
      'Any experience with Kafka?',
      'Did he use Kafka in his projects?',
      'Has Sumit ever worked with Kafka?',
    ],
  },
];

let totalAssertions = 0;

for (const group of INTENT_UNIT_TESTS) {
  for (const q of group.paraphrases) {
    const res = searchBiyooKb(q);
    assert.equal(res.matched, true, `[${group.intent}] Expected matched=true for "${q}", got reason=${res.reason}`);
    assert.equal(res.chunks?.[0]?.id, group.expectedChunkId, `[${group.intent}] Unexpected top chunk for "${q}": ${res.chunks?.[0]?.id}`);
    assert.match(res.answer, group.mustMatchRegex, `[${group.intent}] Answer mismatch for "${q}": ${res.answer}`);
    assert.ok(res.receipts.length >= 1, `[${group.intent}] Expected >=1 receipt for "${q}"`);
    assert.ok(res.answer.length <= 400, `[${group.intent}] Answer >400 chars for "${q}": ${res.answer.length}`);
    totalAssertions++;
  }
}

// Negative controls for Skill Yes/No (skills not in KB must fall back with chips)
const MISSING_SKILL_PARAPHRASES = [
  'Does Sumit know Erlang?',
  'Has he worked with Elixir?',
  'Is he proficient in Haskell?',
  'Does he use Angular?',
  'Has Sumit ever worked with Golang?',
  'Any experience with Cassandra?',
];

for (const q of MISSING_SKILL_PARAPHRASES) {
  const res = searchBiyooKb(q);
  assert.equal(res.matched, false, `[skill-negative] Expected fallback for "${q}", got "${res.answer}"`);
  assert.ok((res.fallbackChips?.length || 0) >= 2, `[skill-negative] Expected fallbackChips for "${q}"`);
  totalAssertions++;
}

// Absent-attribute generic guard checks (distinct from DEV15)
const ABSENT_ATTRIBUTE_PROBES = [
  'What are his hobbies outside coding?',
  'Which technical publications did Sumit write?',
  'Which spoken language is his favourite?',
  'How many patents does he hold?',
  'Does Ratify have a Kubernetes operator?',
  'What is Sumit’s favorite IDE?',
];

for (const q of ABSENT_ATTRIBUTE_PROBES) {
  const res = searchBiyooKb(q);
  assert.equal(res.matched, false, `[absent-attr] Expected fallback for "${q}", got "${res.answer}"`);
  totalAssertions++;
}

// Tokenizer compound preservation tests
assert.ok(cleanAndTokenize('external free-tier demo').includes('free-tier'));
assert.ok(!cleanAndTokenize('external free-tier demo').includes('free'));
assert.ok(cleanAndTokenize('rule-based check').includes('rule-based'));
assert.ok(!cleanAndTokenize('rule-based check').includes('based'));
assert.ok(cleanAndTokenize('token-based auth layer').includes('token-based'));
assert.ok(!cleanAndTokenize('token-based auth layer').includes('based'));
totalAssertions += 6;

// Removed synonym collisions
assert.notEqual(normalizeToken('based'), 'pune');
assert.notEqual(normalizeToken('pytest'), 'tests');
assert.notEqual(normalizeToken('experience'), 'freelance');
assert.notEqual(normalizeToken('finish'), 'graduating');
assert.notEqual(normalizeToken('auto'), 'auto-repair');
assert.notEqual(normalizeToken('repair'), 'auto-repair');
totalAssertions += 6;

console.log(`ALL ${totalAssertions} INTENT, SKILL, ABSENT-ATTRIBUTE, TOKENIZER & SYNONYM UNIT TESTS PASSED!`);
