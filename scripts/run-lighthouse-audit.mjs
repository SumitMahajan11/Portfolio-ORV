import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetUrl = process.argv[2] || 'http://localhost:3098/';
const label = process.argv[3] || 'before';
const chromePath =
  process.env.CHROME_PATH ||
  'C:\\Users\\SUMIT\\AppData\\Local\\ms-playwright\\chromium-1228\\chrome-win64\\chrome.exe';

const resultsDir = path.join('docs', 'benchmarks', 'results', label);
fs.mkdirSync(resultsDir, { recursive: true });
const npmCacheDir = path.join(os.tmpdir(), 'lh-npm-cache');

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function summarizeRun(data) {
  const perf = Math.round((data.categories.performance?.score ?? 0) * 100);
  const a11y = Math.round((data.categories.accessibility?.score ?? 0) * 100);
  const bp = Math.round((data.categories['best-practices']?.score ?? 0) * 100);
  const lcpMs = Math.round(data.audits['largest-contentful-paint']?.numericValue ?? 0);
  const cls = Number((data.audits['cumulative-layout-shift']?.numericValue ?? 0).toFixed(4));
  const tbtMs = Math.round(data.audits['total-blocking-time']?.numericValue ?? 0);
  const inpAudit = data.audits['interaction-to-next-paint']?.numericValue;
  const inpMs = inpAudit != null ? Math.round(inpAudit) : null;
  const resItems = data.audits['resource-summary']?.details?.items || [];
  const totalBytes = resItems.find((i) => i.resourceType === 'total')?.transferSize ?? 0;
  const jsBytes = resItems.find((i) => i.resourceType === 'script')?.transferSize ?? 0;
  const imgBytes = resItems.find((i) => i.resourceType === 'image')?.transferSize ?? 0;
  const totalResBytes = data.audits['total-byte-weight']?.numericValue ?? totalBytes;

  // Collect failing / low-score audits for actionable diagnosis
  const failingA11y = Object.values(data.audits)
    .filter((a) => a.score !== null && a.score < 1 && (data.categories.accessibility?.auditRefs || []).some((r) => r.id === a.id))
    .map((a) => ({ id: a.id, title: a.title, score: a.score, count: a.details?.items?.length ?? 0 }));
  const failingBp = Object.values(data.audits)
    .filter((a) => a.score !== null && a.score < 1 && (data.categories['best-practices']?.auditRefs || []).some((r) => r.id === a.id))
    .map((a) => ({ id: a.id, title: a.title, score: a.score, count: a.details?.items?.length ?? 0 }));
  const opportunities = Object.values(data.audits)
    .filter((a) => (a.details?.type === 'opportunity' || a.details?.overallSavingsMs > 50 || a.details?.overallSavingsBytes > 50000) && a.score !== null && a.score < 0.9)
    .map((a) => ({
      id: a.id,
      title: a.title,
      savingsMs: Math.round(a.details?.overallSavingsMs ?? 0),
      savingsKB: Math.round((a.details?.overallSavingsBytes ?? 0) / 1024),
      displayValue: a.displayValue || '',
    }))
    .sort((a, b) => b.savingsMs - a.savingsMs || b.savingsKB - a.savingsKB);

  return {
    perf,
    a11y,
    bp,
    lcpMs,
    cls,
    tbtMs,
    inpMs,
    totalTransferKB: Math.round(totalBytes / 1024),
    totalByteWeightKB: Math.round(totalResBytes / 1024),
    jsTransferKB: Math.round(jsBytes / 1024),
    imgTransferKB: Math.round(imgBytes / 1024),
    failingA11y,
    failingBp,
    opportunities: opportunities.slice(0, 8),
  };
}

const out = { targetUrl, label, chromePath, modes: {} };

for (const mode of ['mobile', 'desktop']) {
  const runs = [];
  const rawPaths = [];
  const presetFlag = mode === 'desktop' ? '--preset=desktop' : '--form-factor=mobile';

  for (let i = 1; i <= 3; i++) {
    const outPath = path.join(resultsDir, `${mode}_run_${i}.json`);
    rawPaths.push(outPath);
    const cmd = `npx.cmd --cache "${npmCacheDir}" -y lighthouse "${targetUrl}" ${presetFlag} --only-categories=performance,accessibility,best-practices --chrome-flags="--headless=new --no-sandbox --disable-gpu" --output=json --output-path="${outPath}" --quiet`;
    console.log(`[Lighthouse ${label} ${mode} run ${i}/3] Running...`);
    execSync(cmd, {
      stdio: 'inherit',
      env: { ...process.env, CHROME_PATH: chromePath },
    });
    const raw = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    const s = summarizeRun(raw);
    runs.push(s);
    console.log(
      `  -> Perf=${s.perf} A11y=${s.a11y} BP=${s.bp} LCP=${s.lcpMs}ms TBT=${s.tbtMs}ms CLS=${s.cls} JS=${s.jsTransferKB}KB Img=${s.imgTransferKB}KB Total=${s.totalTransferKB}KB`
    );
  }

  out.modes[mode] = {
    runs,
    rawPaths,
    median: {
      perf: Math.round(median(runs.map((r) => r.perf))),
      a11y: Math.round(median(runs.map((r) => r.a11y))),
      bp: Math.round(median(runs.map((r) => r.bp))),
      lcpMs: Math.round(median(runs.map((r) => r.lcpMs))),
      tbtMs: Math.round(median(runs.map((r) => r.tbtMs))),
      cls: Number(median(runs.map((r) => r.cls)).toFixed(4)),
      jsTransferKB: Math.round(median(runs.map((r) => r.jsTransferKB))),
      imgTransferKB: Math.round(median(runs.map((r) => r.imgTransferKB))),
      totalTransferKB: Math.round(median(runs.map((r) => r.totalTransferKB))),
      totalByteWeightKB: Math.round(median(runs.map((r) => r.totalByteWeightKB))),
    },
    diagnostics: runs[1],
  };
}

const summaryPath = path.join('docs', 'benchmarks', `lighthouse-${label}-summary.json`);
fs.writeFileSync(summaryPath, JSON.stringify(out, null, 2));
console.log(`\nSaved summary to ${summaryPath}`);
console.log(JSON.stringify(out, null, 2));
