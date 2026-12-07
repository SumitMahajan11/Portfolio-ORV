import fs from 'node:fs';
import path from 'node:path';
import {
  searchBiyooKb,
  scoreChunksBm25,
} from '../src/components/biyoo/puppet/biyoo-qa-matcher.ts';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Usage: node scripts/run_private_set.mjs <path-to-questions-file>');
  process.exit(1);
}

const resolved = path.resolve(inputPath);
const raw = fs.readFileSync(resolved, 'utf8');
const questions = raw
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line.length > 0);

let matchedCount = 0;
let fallbackCount = 0;

for (let i = 0; i < questions.length; i++) {
  const q = questions[i];
  const res = searchBiyooKb(q);
  const topChunkId =
    res.chunks?.[0]?.id ?? scoreChunksBm25(q)[0]?.chunk.id ?? 'none';
  const status = res.matched ? 'matched' : `fallback(${res.reason || 'abstain'})`;
  if (res.matched) matchedCount++;
  else fallbackCount++;

  console.log(
    `${i + 1}. top_chunk=${topChunkId} | status=${status} | score=${res.score.toFixed(3)} | q="${q}"`
  );
  console.log(`   answer="${res.answer}"`);
}

console.log(
  `\nSummary: total=${questions.length} matched=${matchedCount} fallback=${fallbackCount}`
);
