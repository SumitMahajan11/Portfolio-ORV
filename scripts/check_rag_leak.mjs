import fs from 'node:fs';
import path from 'node:path';

const CHUNKS_PATH = path.resolve('src/content/biyoo-chunks.json');
const HELD_OUT_PATH = path.resolve('scripts/held_out_rag_60.json');

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getWordGrams(words, n) {
  const grams = [];
  for (let i = 0; i <= words.length - n; i++) {
    grams.push(words.slice(i, i + n).join(' '));
  }
  return grams;
}

export function checkRagLeak(chunksPath = CHUNKS_PATH, heldOutPath = HELD_OUT_PATH) {
  const chunks = JSON.parse(fs.readFileSync(chunksPath, 'utf8'));
  const heldOut = JSON.parse(fs.readFileSync(heldOutPath, 'utf8'));
  const collisions = [];

  for (const item of heldOut) {
    const nQ = norm(item.q);
    const wordsQ = nQ.split(' ').filter(Boolean);
    const q3grams = getWordGrams(wordsQ, 3);

    for (const chunk of chunks) {
      const fields = [
        { field: 'topic', val: chunk.topic },
        { field: 'text', val: chunk.text },
        ...(Array.isArray(chunk.keywords)
          ? chunk.keywords.map((kw, idx) => ({ field: `keywords[${idx}]`, val: kw }))
          : []),
      ];

      for (const f of fields) {
        const nC = norm(f.val);
        if (!nC) continue;
        const wordsC = nC.split(' ').filter(Boolean);

        if (nQ === nC) {
          collisions.push({
            type: 'EXACT',
            chunkId: chunk.id,
            field: f.field,
            queryId: item.id,
            query: item.q,
            phrase: f.val,
          });
          continue;
        }

        if (wordsQ.length >= 2 && nC.includes(nQ)) {
          collisions.push({
            type: 'CHUNK_CONTAINS_QUERY',
            chunkId: chunk.id,
            field: f.field,
            queryId: item.id,
            query: item.q,
            phrase: nQ,
          });
          continue;
        }

        if (wordsC.length >= 2 && nQ.includes(nC)) {
          collisions.push({
            type: 'QUERY_CONTAINS_CHUNK',
            chunkId: chunk.id,
            field: f.field,
            queryId: item.id,
            query: item.q,
            phrase: nC,
          });
          continue;
        }

        for (const g of q3grams) {
          // Word-boundary check so substrings inside longer words aren't missed or falsely matched
          const paddedC = ` ${nC} `;
          if (paddedC.includes(` ${g} `)) {
            collisions.push({
              type: 'SHARED_3GRAM',
              chunkId: chunk.id,
              field: f.field,
              queryId: item.id,
              query: item.q,
              phrase: g,
            });
          }
        }
      }
    }
  }

  return { chunksCount: chunks.length, queriesCount: heldOut.length, collisions };
}

if (process.argv[1] && (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('check_rag_leak.mjs'))) {
  const { chunksCount, queriesCount, collisions } = checkRagLeak();
  console.log(
    `Checked ${queriesCount} held-out queries against ${chunksCount} grounded KB chunks.`
  );
  console.log(`Total Collisions: ${collisions.length}`);
  for (const col of collisions) {
    console.log(
      `[COLLISION:${col.type}] ${col.queryId} -> ${col.chunkId}.${col.field} | phrase="${col.phrase}" | q="${col.query}"`
    );
  }
  if (collisions.length > 0) {
    process.exit(1);
  }
}
