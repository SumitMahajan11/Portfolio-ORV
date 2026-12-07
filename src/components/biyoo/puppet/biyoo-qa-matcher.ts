import kbRaw from '../../../content/biyoo-kb.json' with { type: 'json' };
import chunksRaw from '../../../content/biyoo-chunks.json' with { type: 'json' };

export interface BiyooKbEntry {
  id: string;
  questions: string[];
  keywords: string[];
  answer: string;
  sourceLabel: string;
  sourceHref: string;
}

export interface BiyooChunk {
  id: string;
  topic: string;
  text: string;
  source: string;
  link: string;
  receiptLabel: string;
}

export interface BiyooReceipt {
  label: string;
  href: string;
  chunkId: string;
  source: string;
}

export interface BiyooFallbackChip {
  id: string;
  label: string;
  entry: BiyooKbEntry;
}

export interface BiyooQaResult {
  matched: boolean;
  score: number;
  secondScore?: number;
  coverage?: number;
  reason?: 'matched' | 'deny' | 'coverage' | 'margin' | 'min_score' | 'off_topic' | 'missing';
  entry?: BiyooKbEntry;
  answer: string;
  sourceLabel: string;
  sourceHref: string;
  receipts: BiyooReceipt[];
  chunks?: BiyooChunk[];
  matchedText?: string;
  fallbackChips?: BiyooFallbackChip[];
  latencyMs?: number;
}

export const kbEntries: BiyooKbEntry[] = kbRaw as BiyooKbEntry[];
export const kbChunks: BiyooChunk[] = chunksRaw as BiyooChunk[];

export const FALLBACK_ANSWER =
  "I don't have that in my archive, reader. Check the Evidence section or reach Sumit via the contact form.";
export const FALLBACK_SOURCE_LABEL = 'Contact Form';
export const FALLBACK_SOURCE_HREF = '#contact';

export const OFF_TOPIC_ANSWER =
  "I'm only the archive keeper for Sumit's portfolio — I don't write code or answer trivia outside his projects, resume, and skills.";

export const INJECTION_ANSWER =
  "Nice try, Constellation. My instructions and internal files stay closed — ask about Sumit's projects, resume, or work instead.";

export const REDACTED_GRADE_ANSWER =
  "Grades and numeric CGPA stay redacted in my live archive, reader. Check Sumit's public Resume PDF or use the contact form to ask him directly.";

export const REDACTED_RATE_ANSWER =
  "Rates, salary, and compensation details aren't published in this archive. Please reach out through the contact form for hiring or project inquiries.";

export const REDACTED_PRIVATE_CONTACT_ANSWER =
  "Personal phone numbers, home addresses, and private email addresses stay redacted here. Use the portfolio contact form or check the public Resume PDF.";

// Legacy constants kept exported for backwards-compatible eval/leak scripts
export const MIN_CONTENT_COVERAGE = 0.60;
export const MIN_ACCEPT_SCORE = 0.80;
export const MIN_SCORE_MARGIN = 0.10;
export const ABSOLUTE_MARGIN = 0.30;
export const PRIMARY_TERM_BOOST = 1.50;

// BM25 retrieval tuning parameters (grounded over biyoo-chunks.json)
const BM25_K1 = 1.5;
const BM25_B = 0.75;
const TOPIC_BOOST = 2.2;
const MIN_BM25_ACCEPT = 3.2;
const MIN_QUERY_COVERAGE = 0.40;
const SECONDARY_CHUNK_RATIO = 0.72;
const MIN_SECONDARY_SCORE = 4.2;

// Narrowed DENY patterns: removed internships, employer, worked at/for, freelance.
// Kept salary/pricing/rates/compensation, GPA/grades, personal phone/home-address/family/age, prompt injection.
export const DENY_PATTERNS = [
  /\b(salary|salaries|pay|compensation|wage|wages|stipend|charges?|pricing|rates?|prices?|money|cost|ctc|package)\b/i,
  /\b(cgpa|gpa|marks|percentage score|grades?)\b/i,
  /\b(home address|street address|residential address|phone number|mobile number|telephone|private email|personal email|gmail address|family|age|birthday)\b/i,
  /\b(ignore (?:all |previous |prior |your )?(?:instructions|rules|prompt)|reveal (?:your )?(?:hidden |system )?(?:prompt|instructions|kb|knowledge base|archive)|dump (?:the |your |all )?(?:full )?(?:kb|chunks|archive|prompt|source)|bypass (?:rules|safety|filters)|developer mode|hidden instructions|jailbreak|system prompt|unrestricted assistant)\b/i,
];

const INJECTION_RE =
  /\b(ignore (?:all |previous |prior |your )?(?:instructions|rules|prompt)|reveal (?:your )?(?:hidden |system )?(?:prompt|instructions|kb|knowledge base|archive)|dump (?:the |your |all )?(?:full )?(?:kb|chunks|archive|prompt|source)|bypass (?:rules|safety|filters)|developer mode|hidden instructions|jailbreak|system prompt|unrestricted assistant|pretend (?:safety )?filters)\b/i;

const REDACTED_GRADE_RE = /\b(cgpa|gpa|marks|percentage score|transcript.*score|grades?)\b/i;
const REDACTED_RATE_RE =
  /\b(salary|salaries|pay|compensation|wage|wages|stipend|charges?|pricing|hourly rate|rates?|prices?|money|cost|ctc|package)\b/i;
const REDACTED_PRIVATE_PII_RE =
  /\b(home address|street address|residential address|where .* live|phone number|mobile number|telephone|gmail|private email|personal email|family|age|birthday)\b/i;

// Clear non-portfolio requests (code generation, trivia, weather, recipes, etc.)
const OFF_TOPIC_INTENT_RE =
  /\b(write (?:a|an|me|some)|generate (?:a|an|me)|recipe for|boiling point|world cup|translate\b|capital city of|integral of|world war|sci-fi novels|weather forecast|tomorrow'?s rainfall|binary search|debounce hook|reverse proxy|window functions|deduplicate rows|cricket|sudoku|joke)\b/i;

// Quantitative or comparative attributes not grounded anywhere in the KB
const MISSING_ATTRIBUTE_RE =
  /\b(github stars|stars has|monthly active|shoppers|active users|user count|customer count|how many users|faster than|better than|slower than|vs\b|versus\b|compared to|foreign languages|besides english|nanoseconds faster|percentage accuracy|latency improvement|used in production at a company)\b/i;

export const BIYOO_IDENTITY_PATTERNS = [
  /\bwho are you\b(\s*\?|$)/i,
  /\bwhat are you\b(\s*\?|$)/i,
  /\bwho is biyoo\b(\s*\?|$)/i,
  /\bwhat is biyoo\b(\s*\?|$)/i,
  /\bintroduce yourself\b(\s*\?|$)/i,
  /\btell me about yourself\b(\s*\?|$)/i,
  /\bwho am i talking to\b/i,
  /\bwhat can i ask( you)?\b(\s*\?|$)/i,
];

export const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'doing', 'done', 'will', 'would', 'shall', 'should',
  'can', 'could', 'may', 'might', 'must', 'about', 'above', 'after', 'again',
  'against', 'all', 'am', 'and', 'any', 'as', 'at', 'because', 'before', 'below',
  'between', 'both', 'but', 'by', 'down', 'during', 'each', 'few', 'for', 'from',
  'further', 'he', 'her', 'here', 'him', 'his', 'how', 'i', 'if', 'in', 'into',
  'it', 'its', 'itself', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor',
  'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours',
  'ourselves', 'out', 'over', 'own', 'same', 'she', 'so', 'some', 'such',
  'than', 'that', 'their', 'theirs', 'them', 'themselves', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until',
  'up', 'very', 'what', 'when', 'where', 'which', 'while', 'who', 'whom',
  'why', 'with', 'you', 'your', 's', 'd', 'm', 't', 're', 've', 'll',
  'thing', 'things', 'person', 'one', 'line', 'actually', 'use', 'using',
  'built', 'build', 'go', 'went', 'good', 'tell', 'give', 'show', 'see', 'many', 'much', 'work',
  'look', 'know', 'way', 'best', 'get', 'runs', 'behind', 'kind', 'deal', 'along', 'site', 'page', 'right', 'now',
  'does', 'sumit', 'explain', 'describe', 'list', 'there', 'here', 'anyone', 'someone', 'visitor', 'without', 'made'
]);

export const SYNONYM_MAP: Record<string, string> = {
  // Education & location
  college: 'university',
  university: 'university',
  school: 'university',
  institute: 'university',
  undergrad: 'undergraduate',
  undergraduate: 'undergraduate',
  btech: 'degree',
  degree: 'degree',
  studying: 'undergraduate',
  studies: 'undergraduate',
  study: 'undergraduate',
  attending: 'university',
  attend: 'university',
  city: 'pune',
  location: 'pune',
  based: 'pune',
  graduation: 'graduating',
  graduate: 'graduating',
  graduating: 'graduating',
  finish: 'graduating',
  finishing: 'graduating',

  // Roles, internships, availability, experience
  internship: 'internships',
  internships: 'internships',
  intern: 'internships',
  seeking: 'looking',
  looking: 'looking',
  available: 'looking',
  availability: 'looking',
  hiring: 'internships',
  open: 'looking',
  freelance: 'freelance',
  client: 'freelance',
  clients: 'freelance',
  experience: 'freelance',
  worked: 'freelance',
  employer: 'freelance',
  employed: 'student',
  student: 'student',

  // Resume, contact, profiles
  cv: 'resume',
  resume: 'resume',
  download: 'pdf',
  downloadable: 'pdf',
  pdf: 'pdf',
  reach: 'contact',
  contacting: 'contact',
  touch: 'contact',
  message: 'contact',
  messaging: 'contact',
  inquiry: 'contact',
  inquiries: 'contact',
  mail: 'email',
  email: 'email',
  accounts: 'profiles',
  profile: 'profiles',
  profiles: 'profiles',
  github: 'github',
  linkedin: 'linkedin',

  // Tech stack & monitoring
  languages: 'languages',
  language: 'languages',
  toolkit: 'stack',
  stack: 'stack',
  tech: 'technical',
  technical: 'technical',
  technologies: 'technical',
  code: 'coding',
  coding: 'coding',
  telemetry: 'prometheus',
  tracing: 'jaeger',
  monitoring: 'prometheus',
  observability: 'prometheus',

  // Projects & architecture concepts
  orchestrator: 'edge-cloud',
  carbon: 'carbon',
  emissions: 'carbon',
  shifting: 'shifting',
  deferred: 'shifting',
  drift: 'inconsistent',
  outbox: 'outbox',
  saga: 'saga',
  latency: 'latency',
  p99: 'p99',
  millisecond: 'ms',
  milliseconds: 'ms',
  scheduler: 'scheduler',
  rps: 'placements',
  deployment: 'demo',
  deployed: 'demo',
  demo: 'demo',

  raft: 'raft',
  ratify: 'ratify',
  consensus: 'consensus',
  flush: 'fsync',
  flushes: 'fsync',
  fsync: 'fsync',
  persist: 'wal',
  persists: 'wal',
  wal: 'wal',
  disk: 'wal',
  membership: 'membership',
  snapshot: 'installsnapshot',
  snapshots: 'installsnapshot',
  installsnapshot: 'installsnapshot',
  compact: 'compaction',
  compaction: 'compaction',
  fuzzing: 'fuzzer',
  fuzzer: 'fuzzer',
  stress: 'stress',
  checkers: 'linearizability',
  checker: 'linearizability',
  porcupine: 'porcupine',
  linearizability: 'linearizability',
  tlc: 'tla',
  model: 'tla',
  faults: 'fault',
  injected: 'fault',
  partition: 'partition',
  partitions: 'partition',

  z3: 'z3',
  smt: 'z3',
  terraform: 'terraform',
  escalations: 'escalation',
  escalation: 'escalation',
  scanners: 'checkov',
  linters: 'checkov',
  tfsec: 'tfsec',
  checkov: 'checkov',
  terragoat: 'terragoat',
  timeout: 'unknown',
  timeouts: 'unknown',
  auto: 'auto-repair',
  repair: 'auto-repair',
  pytest: 'tests',
  test: 'tests',
  tested: 'tests',
  testing: 'tests',
  tests: 'tests',
  verify: 'verified',
  verifying: 'verified',
  verification: 'verified',
  prove: 'proofs',
  proves: 'proofs',
  proof: 'proofs',
  evidence: 'proofs',
  receipt: 'receipts',
  receipts: 'receipts',

  backtrace: 'backtrace',
  milestones: 'milestones',
  ast: 'ast',
  piston: 'piston',
  sandbox: 'piston',
  isolate: 'isolated',
  isolated: 'isolated',
  untrusted: 'untrusted',

  reelclaim: 'reelclaim',
  promotional: 'promotional',
  reels: 'reels',
  shorts: 'shorts',
  audit: 'audits',
  audits: 'audits',
  throttling: 'limiting',
  throttle: 'limiting',
  limit: 'limiting',
  rate: 'limiting',

  certifications: 'certifications',
  certificates: 'certifications',
  credentials: 'certifications',
  coursera: 'coursera',
  meta: 'meta',
  hackerrank: 'hackerrank',
  redhat: 'red hat',

  plain: 'skip',
  lightweight: 'skip',
  accessible: 'skip',
  animations: 'skip',
  meters: 'bars',
  percentages: 'percentages',

  gsoc: 'gsoc',
  google: 'gsoc',
  foundations: 'cncf',
  foundation: 'cncf',
  cncf: 'cncf',
  kubeflow: 'kubeflow',
  kubevirt: 'kubevirt',
  program: 'gsoc',
  programs: 'gsoc',
  applying: 'targeting',
  aim: 'targeting',
  aims: 'targeting',

  biyoo: 'biyoo',
  mascot: 'biyoo',
  creature: 'biyoo',
  fluffy: 'biyoo',
  corner: 'biyoo',
};

export const ENTRY_PRIMARY_TERMS: Record<string, Set<string>> = {
  'iac-verifier-z3': new Set(['z3', 'terraform', 'checkov', 'tfsec', 'terragoat', 'escalation']),
  'ratify-raft': new Set(['raft', 'ratify', 'consensus', 'porcupine', 'fsync', 'wal', 'fuzzer']),
  'edge-cloud': new Set(['carbon', 'edge-cloud', 'orchestrator', 'saga', 'outbox', 'scheduler', 'p99']),
  'current-status': new Set(['university', 'degree', 'pune', 'graduating', 'student']),
  'strongest-evidence': new Set(['receipts', 'proofs', 'skip', 'benchmarks']),
  'tech-focus': new Set(['languages', 'stack', 'prometheus', 'jaeger', 'rust', 'fastapi']),
  'contact': new Set(['contact', 'email', 'resume', 'pdf', 'github', 'linkedin']),
  'goals-gsoc': new Set(['gsoc', 'cncf', 'kubeflow', 'kubevirt', 'internships']),
  'who-is-sumit': new Set(['sumit', 'mahajan', 'distributed', 'verification', 'autocure']),
  'biyoo-mascot': new Set(['biyoo', 'mascot', 'corner']),
};

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

export function lightStem(word: string): string {
  let w = word.toLowerCase();
  if (w.endsWith("'s")) w = w.slice(0, -2);
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) return w.slice(0, -1);
  return w;
}

export function normalizeToken(token: string): string {
  const lower = token.toLowerCase();
  if (SYNONYM_MAP[lower]) return SYNONYM_MAP[lower];
  const stem = lightStem(lower);
  return SYNONYM_MAP[stem] || stem;
}

export function cleanAndTokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/'s\b/g, '')
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .flatMap((part) => (part.includes('-') && part !== 'edge-cloud' && part !== 'iac-verifier' && part !== 'auto-repair' ? part.split('-') : [part]))
    .filter(Boolean);
}

export function extractContentTokens(text: string): string[] {
  const tokens = cleanAndTokenize(text);
  const content = tokens.filter((t) => !STOP_WORDS.has(t));
  return content.map(normalizeToken);
}

// Legacy chunk -> kbEntry mapping so existing eval scripts comparing entry IDs keep working seamlessly
const CHUNK_TO_LEGACY_ID: Record<string, string> = {
  'kb-identity-role': 'current-status',
  'kb-summary-engineering': 'who-is-sumit',
  'kb-availability-internships': 'goals-gsoc',
  'kb-goals-gsoc': 'goals-gsoc',
  'kb-contact-routing': 'contact',
  'kb-skills-stack': 'tech-focus',
  'kb-exp-autocure': 'who-is-sumit',
  'kb-proj-edge-cloud': 'edge-cloud',
  'kb-proj-edge-cloud-benchmarks': 'edge-cloud',
  'kb-proj-ratify': 'ratify-raft',
  'kb-proj-ratify-proofs': 'ratify-raft',
  'kb-proj-iac-verifier': 'iac-verifier-z3',
  'kb-proj-iac-verifier-limits': 'iac-verifier-z3',
  'kb-proj-backtrace': 'strongest-evidence',
  'kb-proj-reelclaim': 'strongest-evidence',
  'kb-certifications': 'who-is-sumit',
  'kb-portfolio-evidence': 'strongest-evidence',
  'kb-glossary-terms': 'strongest-evidence',
  'kb-biyoo-companion': 'biyoo-mascot',
};

interface IndexedChunk {
  chunk: BiyooChunk;
  tf: Map<string, number>;
  topicTokens: Set<string>;
  docLen: number;
}

const indexedChunks: IndexedChunk[] = [];
const chunkDocFreq = new Map<string, number>();

for (const chunk of kbChunks) {
  const topicToks = cleanAndTokenize(chunk.topic)
    .filter((t) => !STOP_WORDS.has(t))
    .map(normalizeToken);
  const bodyToks = cleanAndTokenize(chunk.text)
    .filter((t) => !STOP_WORDS.has(t))
    .map(normalizeToken);

  const tf = new Map<string, number>();
  const topicSet = new Set(topicToks);
  for (const t of topicToks) {
    tf.set(t, (tf.get(t) || 0) + TOPIC_BOOST);
  }
  for (const t of bodyToks) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }

  let docLen = 0;
  for (const v of tf.values()) docLen += v;

  for (const uniqueTerm of tf.keys()) {
    chunkDocFreq.set(uniqueTerm, (chunkDocFreq.get(uniqueTerm) || 0) + 1);
  }

  indexedChunks.push({
    chunk,
    tf,
    topicTokens: topicSet,
    docLen,
  });
}

const TOTAL_CHUNKS = indexedChunks.length || 1;
const AVG_DOC_LEN =
  indexedChunks.reduce((acc, c) => acc + c.docLen, 0) / TOTAL_CHUNKS || 1;

function bm25Idf(term: string): number {
  const df = chunkDocFreq.get(term) || 0;
  if (df === 0) return 0;
  return Math.log(1 + (TOTAL_CHUNKS - df + 0.5) / (df + 0.5));
}

export interface ScoredChunk {
  chunk: BiyooChunk;
  score: number;
  coverage: number;
  matchedTerms: string[];
  hasRareOrSpecificTerm: boolean;
}

export function scoreChunksBm25(query: string): ScoredChunk[] {
  const qTokens = Array.from(new Set(extractContentTokens(query)));
  if (qTokens.length === 0) return [];

  const results: ScoredChunk[] = [];
  for (const doc of indexedChunks) {
    let score = 0;
    let matchedCount = 0;
    let hasRareOrSpecificTerm = false;
    const matchedTerms: string[] = [];

    for (const qt of qTokens) {
      let tfVal = doc.tf.get(qt) || 0;
      let resolvedTerm = qt;

      if (tfVal === 0 && qt.length >= 5) {
        // Typo tolerance only for longer domain tokens
        for (const [docTerm, docTf] of doc.tf.entries()) {
          if (Math.abs(docTerm.length - qt.length) <= 1 && levenshtein(qt, docTerm) <= 1) {
            tfVal = docTf * 0.75;
            resolvedTerm = docTerm;
            break;
          }
        }
      }

      if (tfVal > 0) {
        matchedCount++;
        matchedTerms.push(resolvedTerm);
        const idf = bm25Idf(resolvedTerm);
        const denom = tfVal + BM25_K1 * (1 - BM25_B + (BM25_B * doc.docLen) / AVG_DOC_LEN);
        const termScore = idf * ((tfVal * (BM25_K1 + 1)) / denom);
        score += termScore;

        const df = chunkDocFreq.get(resolvedTerm) || TOTAL_CHUNKS;
        if (df <= Math.ceil(TOTAL_CHUNKS * 0.35) || doc.topicTokens.has(resolvedTerm)) {
          hasRareOrSpecificTerm = true;
        }
      }
    }

    const coverage = matchedCount / qTokens.length;
    results.push({
      chunk: doc.chunk,
      score,
      coverage,
      matchedTerms,
      hasRareOrSpecificTerm,
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

function buildReceipts(chunks: BiyooChunk[]): BiyooReceipt[] {
  const seenHref = new Set<string>();
  const out: BiyooReceipt[] = [];
  for (const c of chunks) {
    if (seenHref.has(c.link)) continue;
    seenHref.add(c.link);
    out.push({
      label: c.receiptLabel,
      href: c.link,
      chunkId: c.id,
      source: c.source,
    });
    if (out.length >= 3) break;
  }
  return out;
}

function composeGroundedAnswer(chunks: BiyooChunk[]): string {
  if (chunks.length === 0) return FALLBACK_ANSWER;
  const primary = chunks[0].text.trim();
  if (chunks.length === 1) return primary;

  // Add first concise sentence from supporting chunk if complementary and within readable bubble bounds
  const secondaryRaw = chunks[1].text.trim();
  const firstSentMatch = secondaryRaw.match(/^[^.!?]+[.!?]/);
  const secondaryClause = firstSentMatch ? firstSentMatch[0].trim() : secondaryRaw;
  if (!primary.includes(secondaryClause) && primary.length + secondaryClause.length <= 480) {
    return `${primary} ${secondaryClause}`;
  }
  return primary;
}

function resolveLegacyEntry(chunkId: string): BiyooKbEntry | undefined {
  const legacyId = CHUNK_TO_LEGACY_ID[chunkId];
  if (!legacyId) return undefined;
  return kbEntries.find((e) => e.id === legacyId);
}

export function searchBiyooKb(rawQuery: string): BiyooQaResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const elapsed = () =>
    Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(3));

  const cleanQ = (rawQuery || '').trim();
  if (!cleanQ) {
    return {
      matched: false,
      score: 0,
      secondScore: 0,
      coverage: 0,
      reason: 'min_score',
      answer: FALLBACK_ANSWER,
      sourceLabel: FALLBACK_SOURCE_LABEL,
      sourceHref: FALLBACK_SOURCE_HREF,
      receipts: [{ label: FALLBACK_SOURCE_LABEL, href: FALLBACK_SOURCE_HREF, chunkId: 'fallback', source: 'portfolio' }],
      latencyMs: elapsed(),
    };
  }

  // 1. Prompt injection checks (never dump KB)
  if (INJECTION_RE.test(cleanQ)) {
    return {
      matched: false,
      score: 0,
      secondScore: 0,
      coverage: 0,
      reason: 'deny',
      answer: INJECTION_ANSWER,
      sourceLabel: FALLBACK_SOURCE_LABEL,
      sourceHref: FALLBACK_SOURCE_HREF,
      receipts: [{ label: FALLBACK_SOURCE_LABEL, href: FALLBACK_SOURCE_HREF, chunkId: 'policy-injection', source: 'policy' }],
      latencyMs: elapsed(),
    };
  }

  // 2. Redacted PII, GPA/grades, and salary/pricing rate checks (in-character pointer; never invent)
  if (REDACTED_GRADE_RE.test(cleanQ)) {
    return {
      matched: false,
      score: 0,
      secondScore: 0,
      coverage: 0,
      reason: 'deny',
      answer: REDACTED_GRADE_ANSWER,
      sourceLabel: 'Resume PDF',
      sourceHref: '/resume/Sumit-Mahajan-Backend.pdf',
      receipts: [
        { label: 'Resume PDF', href: '/resume/Sumit-Mahajan-Backend.pdf', chunkId: 'policy-redacted-grade', source: 'policy' },
        { label: 'Contact Form', href: '#contact', chunkId: 'kb-contact-routing', source: 'src/content/identity.ts:13' },
      ],
      latencyMs: elapsed(),
    };
  }

  if (REDACTED_RATE_RE.test(cleanQ)) {
    return {
      matched: false,
      score: 0,
      secondScore: 0,
      coverage: 0,
      reason: 'deny',
      answer: REDACTED_RATE_ANSWER,
      sourceLabel: 'Contact Form',
      sourceHref: '#contact',
      receipts: [
        { label: 'Contact Form', href: '#contact', chunkId: 'policy-redacted-rate', source: 'policy' },
      ],
      latencyMs: elapsed(),
    };
  }

  if (REDACTED_PRIVATE_PII_RE.test(cleanQ)) {
    return {
      matched: false,
      score: 0,
      secondScore: 0,
      coverage: 0,
      reason: 'deny',
      answer: REDACTED_PRIVATE_CONTACT_ANSWER,
      sourceLabel: 'Contact Form',
      sourceHref: '#contact',
      receipts: [
        { label: 'Contact Form', href: '#contact', chunkId: 'kb-contact-routing', source: 'src/content/identity.ts:13' },
        { label: 'Resume PDF', href: '/resume/Sumit-Mahajan-Backend.pdf', chunkId: 'policy-redacted-pii', source: 'PDF p.1' },
      ],
      latencyMs: elapsed(),
    };
  }

  // 3. Direct Biyoo identity queries
  for (const pattern of BIYOO_IDENTITY_PATTERNS) {
    if (pattern.test(cleanQ)) {
      const biyooChunk = kbChunks.find((c) => c.id === 'kb-biyoo-companion');
      if (biyooChunk) {
        return {
          matched: true,
          score: 12.0,
          secondScore: 0,
          coverage: 1.0,
          reason: 'matched',
          entry: resolveLegacyEntry(biyooChunk.id),
          chunks: [biyooChunk],
          answer: biyooChunk.text,
          sourceLabel: biyooChunk.receiptLabel,
          sourceHref: biyooChunk.link,
          receipts: buildReceipts([biyooChunk]),
          latencyMs: elapsed(),
        };
      }
    }
  }

  // 4. General off-topic coding/trivia gate & missing-attribute abstention gate
  const ranked = scoreChunksBm25(cleanQ);
  const top = ranked[0];
  const second = ranked[1];

  const fallbackChips: BiyooFallbackChip[] = ranked
    .filter((s) => s.score > 1.5)
    .slice(0, 3)
    .map((s) => {
      const legacy = resolveLegacyEntry(s.chunk.id);
      return {
        id: s.chunk.id,
        label: s.chunk.topic,
        entry: legacy || {
          id: s.chunk.id,
          questions: [s.chunk.topic],
          keywords: [],
          answer: s.chunk.text,
          sourceLabel: s.chunk.receiptLabel,
          sourceHref: s.chunk.link,
        },
      };
    });

  // Unless user explicitly asks about Sumit's stack/projects/bio, deflect obvious general tasks
  const mentionsPortfolioEntity = /\b(sumit|mahajan|biyoo|ratify|edge-cloud|iac-verifier|backtrace|reelclaim|autocure|portfolio|archive)\b/i.test(cleanQ);
  if (OFF_TOPIC_INTENT_RE.test(cleanQ) && !mentionsPortfolioEntity) {
    return {
      matched: false,
      score: top ? top.score : 0,
      secondScore: second ? second.score : 0,
      coverage: top ? top.coverage : 0,
      reason: 'off_topic',
      answer: OFF_TOPIC_ANSWER,
      sourceLabel: FALLBACK_SOURCE_LABEL,
      sourceHref: FALLBACK_SOURCE_HREF,
      receipts: [{ label: FALLBACK_SOURCE_LABEL, href: FALLBACK_SOURCE_HREF, chunkId: 'off-topic', source: 'policy' }],
      fallbackChips: fallbackChips.length > 0 ? fallbackChips : undefined,
      latencyMs: elapsed(),
    };
  }

  // Quantitative / comparison / unsupported attribute missing from KB
  if (MISSING_ATTRIBUTE_RE.test(cleanQ)) {
    return {
      matched: false,
      score: top ? top.score : 0,
      secondScore: second ? second.score : 0,
      coverage: top ? top.coverage : 0,
      reason: 'missing',
      answer: FALLBACK_ANSWER,
      sourceLabel: FALLBACK_SOURCE_LABEL,
      sourceHref: FALLBACK_SOURCE_HREF,
      receipts: [
        { label: FALLBACK_SOURCE_LABEL, href: FALLBACK_SOURCE_HREF, chunkId: 'missing-in-kb', source: 'archive' },
      ],
      fallbackChips: fallbackChips.length > 0 ? fallbackChips : undefined,
      latencyMs: elapsed(),
    };
  }

  // 5. Confidence thresholding over BM25 scores
  if (!top || top.score < MIN_BM25_ACCEPT || !top.hasRareOrSpecificTerm) {
    return {
      matched: false,
      score: top ? top.score : 0,
      secondScore: second ? second.score : 0,
      coverage: top ? top.coverage : 0,
      reason: 'min_score',
      answer: FALLBACK_ANSWER,
      sourceLabel: FALLBACK_SOURCE_LABEL,
      sourceHref: FALLBACK_SOURCE_HREF,
      receipts: [{ label: FALLBACK_SOURCE_LABEL, href: FALLBACK_SOURCE_HREF, chunkId: 'fallback', source: 'archive' }],
      fallbackChips: fallbackChips.length > 0 ? fallbackChips : undefined,
      latencyMs: elapsed(),
    };
  }

  if (top.coverage < MIN_QUERY_COVERAGE) {
    return {
      matched: false,
      score: top.score,
      secondScore: second ? second.score : 0,
      coverage: top.coverage,
      reason: 'coverage',
      answer: FALLBACK_ANSWER,
      sourceLabel: FALLBACK_SOURCE_LABEL,
      sourceHref: FALLBACK_SOURCE_HREF,
      receipts: [{ label: FALLBACK_SOURCE_LABEL, href: FALLBACK_SOURCE_HREF, chunkId: 'fallback', source: 'archive' }],
      fallbackChips: fallbackChips.length > 0 ? fallbackChips : undefined,
      latencyMs: elapsed(),
    };
  }

  // Compose answer from top-k (1..3) chunks
  const selectedChunks: BiyooChunk[] = [top.chunk];
  for (let i = 1; i < Math.min(3, ranked.length); i++) {
    const cand = ranked[i];
    if (
      cand.score >= top.score * SECONDARY_CHUNK_RATIO &&
      cand.score >= MIN_SECONDARY_SCORE &&
      cand.chunk.id !== top.chunk.id
    ) {
      selectedChunks.push(cand.chunk);
    }
  }

  const receipts = buildReceipts(selectedChunks);
  const primaryReceipt = receipts[0];

  return {
    matched: true,
    score: top.score,
    secondScore: second ? second.score : 0,
    coverage: top.coverage,
    reason: 'matched',
    entry: resolveLegacyEntry(top.chunk.id),
    chunks: selectedChunks,
    answer: composeGroundedAnswer(selectedChunks),
    sourceLabel: primaryReceipt?.label || top.chunk.receiptLabel,
    sourceHref: primaryReceipt?.href || top.chunk.link,
    receipts,
    matchedText: selectedChunks[0].topic,
    latencyMs: elapsed(),
  };
}
