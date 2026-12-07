import fs from 'node:fs';
import path from 'node:path';

const RESUME_MD_PATH = path.resolve('docs/kb-sources/resume.md');
const OUT_CHUNKS_PATH = path.resolve('src/content/biyoo-chunks.json');

// Security / privacy & unpublished safety invariants
const FORBIDDEN_PATTERNS = [
  { name: 'raw gmail', re: /[a-z0-9._%+-]+@gmail\.com/i },
  { name: 'numeric cgpa 8.1', re: /\b8\.1\s*\/\s*10\b|\bcgpa\b[:\s]*8\.1\b/i },
  { name: 'legacy instafake url', re: /github\.com\/SumitMahajan11\/Instafake\b/i },
  { name: 'reelclaim 94% accuracy', re: /94\.00%\s*accuracy/i },
  { name: 'unpublished project echo/lumina', re: /\b(lumina[\s-]*clinical|echo\b.*voice assistant)\b/i },
];

export function buildChunks() {
  const md = fs.readFileSync(RESUME_MD_PATH, 'utf8');

  // Parse chunks strictly up to the Dropped Facts Log section
  const body = md.split('## Leftover Dropped Facts Log')[0] || md;
  const headingRe = /^### `([a-z0-9-]+)`\s*$/gm;
  const matches = [...body.matchAll(headingRe)];

  if (matches.length === 0) {
    throw new Error(`No chunk sections found in ${RESUME_MD_PATH}`);
  }

  const chunks = [];
  const seenIds = new Set();

  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1];
    if (seenIds.has(id)) {
      throw new Error(`Duplicate chunk id: ${id}`);
    }
    seenIds.add(id);

    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    const block = body.slice(start, end);

    const topicMatch = block.match(/^- \*\*Topic:\*\*\s*(.+)$/m);
    const textMatch = block.match(/^- \*\*Text:\*\*\s*(.+)$/m);
    const sourceMatch = block.match(/^- \*\*Source:\*\*\s*(.+)$/m);
    const receiptMatch = block.match(/^- \*\*Receipt:\*\*\s*`([^`]+)`\s*\(([^)]+)\)\s*$/m);

    if (!topicMatch || !textMatch || !sourceMatch || !receiptMatch) {
      throw new Error(
        `Chunk '${id}' is missing required fields (Topic, Text, Source, or Receipt)`
      );
    }

    const stripTicks = (s) => s.replace(/`([^`]+)`/g, '$1').trim();
    const topic = stripTicks(topicMatch[1]);
    const text = stripTicks(textMatch[1]);
    const source = sourceMatch[1].trim();
    const link = receiptMatch[1].replace(/`/g, '').trim();
    const receiptLabel = stripTicks(receiptMatch[2]);

    const combined = `${topic}\n${text}\n${source}\n${link}`;
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.re.test(combined)) {
        throw new Error(`Forbidden content '${rule.name}' detected in chunk '${id}'`);
      }
    }

    chunks.push({
      id,
      topic,
      text,
      source,
      link,
      receiptLabel,
    });
  }

  // Cross-verify core project facts remain aligned with src/content/projects.ts & hero-proof.ts
  const projectsSrc = fs.readFileSync(path.resolve('src/content/projects.ts'), 'utf8');
  if (!projectsSrc.includes('github.com/SumitMahajan11/ReelClaim')) {
    throw new Error('Expected canonical ReelClaim repo URL in src/content/projects.ts');
  }

  fs.writeFileSync(OUT_CHUNKS_PATH, JSON.stringify(chunks, null, 2) + '\n', 'utf8');
  return chunks;
}

if (process.argv[1] && (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('build-biyoo-chunks.mjs'))) {
  const chunks = buildChunks();
  console.log(`Built ${chunks.length} grounded chunks -> ${path.relative(process.cwd(), OUT_CHUNKS_PATH)}`);
}
