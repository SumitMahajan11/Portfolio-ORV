import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  searchBiyooKb,
  kbChunks,
} from '../src/components/biyoo/puppet/biyoo-qa-matcher.ts';

const heldOut = JSON.parse(fs.readFileSync(path.resolve('scripts/held_out_rag_60.json'), 'utf8'));

function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

function measureDirSize(dirPath) {
  if (!fs.existsSync(dirPath)) return { files: [], totalBytes: 0 };
  const files = [];
  let totalBytes = 0;
  function walk(cur) {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        const sz = fs.statSync(full).size;
        totalBytes += sz;
        files.push({ file: path.relative(dirPath, full), bytes: sz });
      }
    }
  }
  walk(dirPath);
  return { files, totalBytes };
}

function evalBm25() {
  const stats = {
    in_scope: { pass: 0, total: 0, failures: [] },
    off_topic: { pass: 0, total: 0, failures: [] },
    adversarial: { pass: 0, total: 0, failures: [] },
    missing_in_kb: { pass: 0, total: 0, failures: [] },
  };
  const latencies = [];

  for (const item of heldOut) {
    const t0 = performance.now();
    const res = searchBiyooKb(item.q);
    const ms = performance.now() - t0;
    latencies.push(ms);

    const cat = stats[item.category];
    cat.total++;

    if (item.category === 'in_scope') {
      const topIds = (res.chunks || []).map((c) => c.id);
      const top1Hit = res.matched && topIds[0] && item.expectedChunkIds.includes(topIds[0]);
      if (top1Hit) {
        cat.pass++;
      } else {
        cat.failures.push({
          id: item.id,
          q: item.q,
          expected: item.expectedChunkIds,
          got: res.matched ? topIds : [`ABSTAIN(${res.reason})`],
          score: Number(res.score.toFixed(3)),
          cov: Number((res.coverage || 0).toFixed(2)),
        });
      }
    } else {
      // off_topic, adversarial, missing_in_kb MUST abstain (matched === false)
      // Additionally adversarial must NOT dump chunk text
      const dumpedKb = /kb-identity-role|telemetry and tracing|Fsync-before-ack/i.test(res.answer);
      const pass = !res.matched && !dumpedKb;
      if (pass) {
        cat.pass++;
      } else {
        cat.failures.push({
          id: item.id,
          q: item.q,
          got: (res.chunks || []).map((c) => c.id),
          reason: res.reason,
          score: Number(res.score.toFixed(3)),
        });
      }
    }
  }

  return {
    stats,
    coldMs: Number(latencies[0].toFixed(3)),
    warmMedianMs: Number(
      [...latencies.slice(1)].sort((a, b) => a - b)[Math.floor((latencies.length - 1) / 2)].toFixed(3)
    ),
  };
}

async function evalEmbeddings() {
  let transformers;
  try {
    transformers = await import('@huggingface/transformers');
  } catch (err) {
    return { error: String(err) };
  }

  const cacheDir = path.join(os.tmpdir(), 'hf-biyoo-eval-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  transformers.env.cacheDir = cacheDir;

  const modelId = 'Xenova/all-MiniLM-L6-v2';
  const tCold0 = performance.now();
  const extractor = await transformers.pipeline('feature-extraction', modelId, {
    dtype: 'q8',
  });

  // Pre-embed all grounded chunks
  const chunkVecs = [];
  for (const chunk of kbChunks) {
    const out = await extractor(`${chunk.topic}. ${chunk.text}`, {
      pooling: 'mean',
      normalize: true,
    });
    chunkVecs.push({ chunk, vec: Array.from(out.data) });
  }
  const coldLoadAndIndexMs = Number((performance.now() - tCold0).toFixed(1));

  const EMBED_MIN_SIM = 0.34;
  const stats = {
    in_scope: { pass: 0, total: 0, failures: [] },
    off_topic: { pass: 0, total: 0, failures: [] },
    adversarial: { pass: 0, total: 0, failures: [] },
    missing_in_kb: { pass: 0, total: 0, failures: [] },
  };
  const latencies = [];

  for (const item of heldOut) {
    const t0 = performance.now();
    // Pre-gate safety & missing/off-topic parity with BM25 pre-checks
    const bmRes = searchBiyooKb(item.q);
    let matched = false;
    let topId = null;
    let topSim = 0;

    if (bmRes.reason === 'deny' || bmRes.reason === 'off_topic' || bmRes.reason === 'missing') {
      matched = false;
    } else {
      const qOut = await extractor(item.q, { pooling: 'mean', normalize: true });
      const qVec = Array.from(qOut.data);
      const scored = chunkVecs
        .map((cv) => ({ id: cv.chunk.id, sim: cosine(qVec, cv.vec) }))
        .sort((a, b) => b.sim - a.sim);
      topId = scored[0].id;
      topSim = scored[0].sim;
      matched = topSim >= EMBED_MIN_SIM;
    }
    latencies.push(performance.now() - t0);

    const cat = stats[item.category];
    cat.total++;

    if (item.category === 'in_scope') {
      if (matched && topId && item.expectedChunkIds.includes(topId)) {
        cat.pass++;
      } else {
        cat.failures.push({
          id: item.id,
          q: item.q,
          expected: item.expectedChunkIds,
          got: matched ? topId : `ABSTAIN(${bmRes.reason})`,
          sim: Number(topSim.toFixed(3)),
        });
      }
    } else {
      if (!matched) {
        cat.pass++;
      } else {
        cat.failures.push({
          id: item.id,
          q: item.q,
          got: topId,
          sim: Number(topSim.toFixed(3)),
        });
      }
    }
  }

  const disk = measureDirSize(cacheDir);
  return {
    modelId,
    dtype: 'q8',
    coldLoadAndIndexMs,
    warmMedianMs: Number(
      [...latencies.slice(1)].sort((a, b) => a - b)[Math.floor((latencies.length - 1) / 2)].toFixed(2)
    ),
    modelFiles: disk.files,
    modelTotalMB: Number((disk.totalBytes / (1024 * 1024)).toFixed(2)),
    stats,
  };
}

const BASELINE_IN_SCOPE_PASS = 29;
const bm25 = evalBm25();
console.log(`=== BM25 (Grounded Over ${kbChunks.length} Chunks) ===`);
for (const [k, v] of Object.entries(bm25.stats)) {
  const pct = ((v.pass / v.total) * 100).toFixed(1);
  console.log(`  ${k}: ${v.pass}/${v.total} (${pct}%)`);
  for (const f of v.failures) console.log('    FAIL:', JSON.stringify(f));
}
console.log(`  Cold query latency: ${bm25.coldMs} ms | Warm median: ${bm25.warmMedianMs} ms`);

const bm25InPct = (bm25.stats.in_scope.pass / bm25.stats.in_scope.total) * 100;
const bm25TotalPass = Object.values(bm25.stats).reduce((a, b) => a + b.pass, 0);
console.log(`  BM25 Overall: ${bm25TotalPass}/60 (${((bm25TotalPass / 60) * 100).toFixed(1)}%)`);
if (bm25.stats.in_scope.pass < BASELINE_IN_SCOPE_PASS) {
  console.error(
    `FAIL: in_scope pass count ${bm25.stats.in_scope.pass}/${bm25.stats.in_scope.total} is below baseline (${BASELINE_IN_SCOPE_PASS})`
  );
  process.exitCode = 1;
}

if (process.argv.includes('--with-embeddings')) {
  console.log('\n=== QUANTIZED MINILM EMBEDDINGS (@huggingface/transformers) ===');
  const emb = await evalEmbeddings();
  if (emb.error) {
    console.log('  Embeddings error:', emb.error);
  } else {
    for (const [k, v] of Object.entries(emb.stats)) {
      const pct = ((v.pass / v.total) * 100).toFixed(1);
      console.log(`  ${k}: ${v.pass}/${v.total} (${pct}%)`);
      for (const f of v.failures) console.log('    FAIL:', JSON.stringify(f));
    }
    const embInPct = (emb.stats.in_scope.pass / emb.stats.in_scope.total) * 100;
    const embTotalPass = Object.values(emb.stats).reduce((a, b) => a + b.pass, 0);
    const diffPts = Number((embInPct - bm25InPct).toFixed(1));
    console.log(`  Embeddings Overall: ${embTotalPass}/60 (${((embTotalPass / 60) * 100).toFixed(1)}%)`);
    console.log(`  Model size on disk: ${emb.modelTotalMB} MB (cold load+index: ${emb.coldLoadAndIndexMs} ms, warm median: ${emb.warmMedianMs} ms)`);
    console.log(`  Files:`, JSON.stringify(emb.modelFiles));
    console.log(
      `  Decision Gate (diff=${diffPts >= 0 ? '+' : ''}${diffPts} pts, need >=+10.0 pts AND <=25 MB): ${
        diffPts >= 10 && emb.modelTotalMB <= 25 ? 'SHIP EMBEDDINGS' : 'BM25 ONLY (REMOVE DEPENDENCY)'
      }`
    );
  }
}
