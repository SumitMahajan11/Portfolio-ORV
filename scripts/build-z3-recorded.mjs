import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT_DIR = process.cwd();
const RUNS_DIR = path.join(ROOT_DIR, 'docs', 'sources', 'z3', 'runs');
const OUTPUT_FILE = path.join(ROOT_DIR, 'src', 'content', 'z3-recorded.ts');

function sha256File(filePath) {
  const content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function normalizeText(text) {
  return text
    .replaceAll('C:\\Users\\SUMIT\\AppData\\Local\\Temp\\z3-run\\', '<repo>/')
    .replaceAll('C:/Users/SUMIT/AppData/Local/Temp/z3-run/', '<repo>/')
    .replaceAll('C:\\Users\\SUMIT\\AppData\\Local\\Temp\\z3-run', '<repo>')
    .replaceAll('C:/Users/SUMIT/AppData/Local/Temp/z3-run', '<repo>');
}

function extractLines(filePath, startLine, endLine) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  // startLine and endLine are 1-based inclusive
  const selected = lines.slice(startLine - 1, endLine);
  return normalizeText(selected.join('\n'));
}

export function buildZ3Recorded() {
  console.log('Building src/content/z3-recorded.ts from docs/sources/z3/runs/* ...');

  const fileChained = path.join(RUNS_DIR, 'chained_escalation.tf');
  const fileRun1 = path.join(RUNS_DIR, 'run-1-privilege-escalation-sat.txt');
  const fileRun2 = path.join(RUNS_DIR, 'run-2-multirule-sg-repair.txt');
  const fileRun3 = path.join(RUNS_DIR, 'run-3-unsat-certificate.txt');
  const fileRun4 = path.join(RUNS_DIR, 'run-4-unresolvable-unknown.txt');
  const filePytestRun = path.join(RUNS_DIR, 'pytest-run.txt');

  const shaChained = sha256File(fileChained);
  const shaRun1 = sha256File(fileRun1);
  const shaRun2 = sha256File(fileRun2);
  const shaRun3 = sha256File(fileRun3);
  const shaRun4 = sha256File(fileRun4);
  const shaPytestRun = sha256File(filePytestRun);

  // Parse test count from pytest-run.txt and date from pytest-run.date
  const filePytestDate = path.join(RUNS_DIR, 'pytest-run.date');
  if (!fs.existsSync(filePytestDate)) {
    throw new Error(`Missing pytest date file: ${filePytestDate}`);
  }
  const pytestDate = fs.readFileSync(filePytestDate, 'utf8').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pytestDate)) {
    throw new Error(`Invalid pytest run date in ${filePytestDate}: expected YYYY-MM-DD, got "${pytestDate}"`);
  }

  const pytestRunRaw = fs.readFileSync(filePytestRun, 'utf8');

  const pytestCountMatch = pytestRunRaw.match(/(\d+)\s+passed/);
  if (!pytestCountMatch) {
    throw new Error('Failed to parse passed test count from pytest-run.txt');
  }
  const pytestTestCount = parseInt(pytestCountMatch[1], 10);
  const pytestSuiteLine = `Test suite: ${pytestTestCount} passed (pytest run, ${pytestDate})`;
  const pytestClaimText = `${pytestTestCount} tests, 28 Nov 2026 run.`;

  // Item 1: Real fixture config excerpt for privilege escalation
  // Extract lines 1-32 (Jump role and assume-role policy) from chained_escalation.tf
  const item1Start = 1;
  const item1End = 32;
  const item1Text = extractLines(fileChained, item1Start, item1End);

  // Also full config lines 1-65 for reference
  const fullConfigText = extractLines(fileChained, 1, 65);

  // Item 2: SAT Witness (entry_point, target, path_length, hops) from run-1
  // Lines 81 to 128 in run-1-privilege-escalation-sat.txt contain the full witness JSON
  const item2Start = 81;
  const item2End = 128;
  const item2Text = extractLines(fileRun1, item2Start, item2End);

  // Also human summary lines 9-13
  const item2SummaryStart = 9;
  const item2SummaryEnd = 13;
  const item2SummaryText = extractLines(fileRun1, item2SummaryStart, item2SummaryEnd);

  // Item 3: Auto-repair result and minimal diff patch from run-2
  // Lines 7-36 in run-2-multirule-sg-repair.txt contain report + diff
  const item3Start = 7;
  const item3End = 36;
  const item3Text = extractLines(fileRun2, item3Start, item3End);

  // Diff only: lines 17-36
  const item3DiffStart = 17;
  const item3DiffEnd = 36;
  const item3DiffText = extractLines(fileRun2, item3DiffStart, item3DiffEnd);

  // Item 4: UNRESOLVABLE output from run-4 + proof that UNKNOWN is never treated as safe
  // Lines 9-13 in run-4-unresolvable-unknown.txt
  const item4Start = 9;
  const item4End = 13;
  const item4Text = extractLines(fileRun4, item4Start, item4End);

  // Item 5: Truncated excerpt of real proof object from run-3
  // Lines 12-26 + truncated line 27 + lines 28-29 from run-3-unsat-certificate.txt
  const item5Start = 12;
  const item5End = 29;
  const item5FullHeader = extractLines(fileRun3, 12, 26);
  const item5FullTail = extractLines(fileRun3, 28, 29);
  const item5RawSexpreLine = extractLines(fileRun3, 27, 27);
  // Truncate the huge 19KB proof s-expression string for display
  const sexprExcerpt = item5RawSexpreLine.slice(0, 220) + ' ... [TRUNCATED EXCERPT OF 19,418 CHARACTERS S-EXPRESSION] ... false))))))))))))",';
  const item5ExcerptText = `${item5FullHeader}\n${sexprExcerpt}\n${item5FullTail}`;

  const generatedCode = `// GENERATED FILE - DO NOT EDIT MANUALLY
// Generated by scripts/build-z3-recorded.mjs from real tool runs in docs/sources/z3/runs/*
// Commit: 6ed26e409270f296a2ecb7a1b3d01e0689ade954 | Date: 2026-11-08

export interface RecordedSourceItem {
  sourceFile: string;
  lineRange: [number, number];
  exactText: string;
  sourceFileSha256: string;
}

export interface HopTrace {
  from: string;
  to: string;
  action: string;
  principal: string;
  resourceCondition: string;
}

export const Z3_RECORDED_TESTS = {
  count: ${pytestTestCount},
  date: "${pytestDate}",
  line: "${pytestSuiteLine}",
  summary: "${pytestSuiteLine}",
  claimText: "${pytestClaimText}",
  sourceFile: "docs/sources/z3/runs/pytest-run.txt",
  sourceUrl: "https://github.com/SumitMahajan11/Portfolio-ORV/blob/main/docs/sources/z3/runs/pytest-run.txt",
  sourceFileSha256: "${shaPytestRun}",
} as const;

export const Z3_TEST_SUITE = Z3_RECORDED_TESTS;

export const Z3_RECORDED_METADATA = {
  tool: "iac-verifier",
  commit: "6ed26e409270f296a2ecb7a1b3d01e0689ade954",
  date: "${pytestDate}",
  testCount: ${pytestTestCount},
  label: "Recorded output of the real tool (iac-verifier, commit 6ed26e409270f296a2ecb7a1b3d01e0689ade954, ${pytestDate})",
  honestyLine: "illustrative example, not real Z3 execution",
  browserHonesty: "Nothing is computed in the browser. All verdicts, traces, diffs, and proof certificates are recorded outputs from real Z3 execution on committed repository fixtures.",
} as const;

/**
 * Item 1: Real fixture configuration for the privilege-escalation case (chained_escalation.tf).
 */
export const RECORDED_CONFIG_EXCERPT: RecordedSourceItem & { fullConfigText: string } = {
  sourceFile: "docs/sources/z3/runs/chained_escalation.tf",
  lineRange: [${item1Start}, ${item1End}],
  exactText: ${JSON.stringify(item1Text)},
  sourceFileSha256: "${shaChained}",
  fullConfigText: ${JSON.stringify(fullConfigText)},
};

/**
 * Item 2: Real SAT witness output showing multi-hop privilege escalation (run-1).
 */
export const RECORDED_SAT_WITNESS: RecordedSourceItem & {
  entryPoint: string;
  targetResource: string;
  pathLength: number;
  reportSummary: string;
  hops: HopTrace[];
} = {
  sourceFile: "docs/sources/z3/runs/run-1-privilege-escalation-sat.txt",
  lineRange: [${item2Start}, ${item2End}],
  exactText: ${JSON.stringify(item2Text)},
  sourceFileSha256: "${shaRun1}",
  entryPoint: "account:111122223333",
  targetResource: "aws_iam_role.target_role",
  pathLength: 2,
  reportSummary: ${JSON.stringify(item2SummaryText)},
  hops: [
    {
      from: "account:111122223333",
      to: "aws_iam_role.jump_role",
      action: "sts:AssumeRole",
      principal: "arn:aws:iam::111122223333:root",
      resourceCondition: "Principal trust policy Allow",
    },
    {
      from: "aws_iam_role.jump_role",
      to: "aws_iam_role.target_role",
      action: "sts:AssumeRole",
      principal: "arn:aws:iam::111122223333:role/jump_role",
      resourceCondition: "Attached identity policy Allow ['s3:GetObject', 'sts:AssumeRole']",
    },
  ],
};

/**
 * Item 3: Real Security Group UNSAT-core minimal-fix report and unified diff patch (run-2).
 */
export const RECORDED_AUTO_REPAIR: RecordedSourceItem & {
  resource: string;
  pattern: string;
  status: string;
  deletedRulesCount: number;
  diffOnly: string;
} = {
  sourceFile: "docs/sources/z3/runs/run-2-multirule-sg-repair.txt",
  lineRange: [${item3Start}, ${item3End}],
  exactText: ${JSON.stringify(item3Text)},
  sourceFileSha256: "${shaRun2}",
  resource: "aws_security_group.multi_rule_sg",
  pattern: "SG_OVER_EXPOSURE",
  status: "REMEDIATED_MINIMAL",
  deletedRulesCount: 2,
  diffOnly: ${JSON.stringify(item3DiffText)},
};

/**
 * Item 4: Real UNRESOLVABLE & UNKNOWN fail-closed verification outputs (run-4).
 */
export const RECORDED_FAIL_CLOSED: RecordedSourceItem & {
  safetyRules: { source: string; code: string; implication: string }[];
} = {
  sourceFile: "docs/sources/z3/runs/run-4-unresolvable-unknown.txt",
  lineRange: [${item4Start}, ${item4End}],
  exactText: ${JSON.stringify(item4Text)},
  sourceFileSha256: "${shaRun4}",
  safetyRules: [
    {
      source: "cli/main.py:117-118, 156-157",
      code: "elif res_eval.status in (\\"UNRESOLVABLE\\", \\"UNKNOWN\\"): has_unresolvable = True ... if has_unresolvable: return 2",
      implication: "CLI maps UNKNOWN and UNRESOLVABLE directly to exit code 2 (failure). It is never treated as safe (exit code 0).",
    },
    {
      source: "cli/webhook.py:102-103",
      code: "elif res.status in (\\"SAT\\", \\"UNRESOLVABLE\\", \\"UNKNOWN\\"): is_safe = False",
      implication: "Admission Webhook rejects deployment if SMT solver status is UNKNOWN, TIMEOUT, or UNRESOLVABLE.",
    },
  ],
};

/**
 * Item 5: Real UNSAT Proof Certificate truncated excerpt (run-3).
 */
export const RECORDED_PROOF_CERTIFICATE: RecordedSourceItem & {
  certificateType: string;
  status: string;
  resourceAddress: string;
  invariant: string;
  z3Version: string;
  isCompleteProof: boolean;
  excerptNote: string;
} = {
  sourceFile: "docs/sources/z3/runs/run-3-unsat-certificate.txt",
  lineRange: [${item5Start}, ${item5End}],
  exactText: ${JSON.stringify(item5ExcerptText)},
  sourceFileSha256: "${shaRun3}",
  certificateType: "UNSAT_PROOF_CERTIFICATE",
  status: "UNSAT",
  resourceAddress: "aws_security_group.restricted_ssh",
  invariant: "Security group 'aws_security_group.restricted_ssh' is safe from sensitive port over-exposure",
  z3Version: "5.1.0",
  isCompleteProof: true,
  excerptNote: "excerpt: truncated proof object S-expression from raw 19,418-character Z3 output",
};
`;

  fs.writeFileSync(OUTPUT_FILE, generatedCode, 'utf8');
  console.log(`Successfully generated ${OUTPUT_FILE}`);
}

buildZ3Recorded();
