/**
 * scripts/check-project-layout.mjs
 *
 * Verifies project action budgets, empty headings, absence of local paths,
 * visibility of required notices, world column alignment, viewport overflow,
 * fixed-element bounds, notice font sizes, and Ratify player CSP/WASM health
 * across 375px, 1280px, 1440px, and 1920px against the production build
 * using headless Chrome via CDP.
 */

import cp from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';

const ROOT = process.cwd();
const PORT = 3021;
const CDP_PORT = 9241;
const BASE_URL = `http://localhost:${PORT}`;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.setTimeout(6000, () => {
      req.destroy();
      reject(new Error(`Timeout ${url}`));
    });
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.callbacks = new Map();
    this.eventHandlers = new Map();
  }
  on(method, handler) {
    if (!this.eventHandlers.has(method)) {
      this.eventHandlers.set(method, []);
    }
    this.eventHandlers.get(method).push(handler);
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = rej;
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        const { resolve, reject } = this.callbacks.get(msg.id);
        this.callbacks.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && this.eventHandlers.has(msg.method)) {
        for (const handler of this.eventHandlers.get(msg.method)) {
          handler(msg.params);
        }
      }
    };
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || res.exceptionDetails.exception?.description);
    }
    return res.result?.value;
  }
  close() {
    if (this.ws) this.ws.close();
  }
}

const SELF_TEST = process.argv.includes('--self-test');

const WORLD_SPECS = [
  {
    id: '#edge-cloud',
    name: 'edge-cloud',
    expectedNotices: 1,
    notices: ['Free-tier demo. The backend may be asleep'],
  },
  {
    id: '#ratify',
    name: 'ratify',
    expectedNotices: 2,
    notices: ['not a performance benchmark', 'not a throughput benchmark'],
  },
  {
    id: '#iac-verifier',
    name: 'iac-verifier',
    expectedNotices: 1,
    notices: ['GCP Auto-Repair: Not supported'],
  },
];

async function measureDesktopWorlds(cdp) {
  return cdp.eval(`(async () => {
    const specs = ${JSON.stringify(WORLD_SPECS)};

    const parseRgba = (str) => {
      const m = str && str.match(/rgba?\\(([^)]+)\\)/i);
      if (!m) return { r: 0, g: 0, b: 0, a: 0 };
      const parts = m[1].split(',').map((s) => parseFloat(s.trim()));
      return {
        r: parts[0] ?? 0,
        g: parts[1] ?? 0,
        b: parts[2] ?? 0,
        a: parts.length >= 4 && !Number.isNaN(parts[3]) ? parts[3] : 1,
      };
    };

    const blendOver = (fg, bg) => {
      const a = fg.a;
      return {
        r: fg.r * a + bg.r * (1 - a),
        g: fg.g * a + bg.g * (1 - a),
        b: fg.b * a + bg.b * (1 - a),
        a: 1,
      };
    };

    const effectiveBg = (el) => {
      const chain = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        chain.push(parseRgba(getComputedStyle(cur).backgroundColor));
        cur = cur.parentElement;
      }
      let bg = { r: 7, g: 8, b: 11, a: 1 };
      for (let i = chain.length - 1; i >= 0; i--) {
        if (chain[i].a > 0) {
          bg = blendOver(chain[i], bg);
        }
      }
      return bg;
    };

    const relLum = ({ r, g, b }) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };

    const contrastRatio = (fg, bg) => {
      const compFg = fg.a < 1 ? blendOver(fg, bg) : fg;
      const l1 = relLum(compFg);
      const l2 = relLum(bg);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    };

    const reports = [];
    for (const spec of specs) {
      const worldEl = document.querySelector(spec.id);
      if (!worldEl) {
        reports.push({ name: spec.name, expectedNotices: spec.expectedNotices, missingWorld: true });
        continue;
      }
      worldEl.scrollIntoView({ behavior: 'instant', block: 'start' });
      await new Promise((r) => setTimeout(r, 200));

      const actionsEl = worldEl.querySelector('[data-project-actions]');
      const detailsEl = worldEl.querySelector('[data-project-details]');
      const actionsRect = actionsEl ? actionsEl.getBoundingClientRect() : null;
      const detailsRect = detailsEl ? detailsEl.getBoundingClientRect() : null;

      const noticeCandidates = Array.from(
        worldEl.querySelectorAll('div.w-full.rounded-md.border.font-mono')
      );
      const matchedNotices = spec.notices.map((phrase) => {
        const el = noticeCandidates.find((node) => (node.textContent || '').includes(phrase));
        if (!el) return { phrase, found: false };
        const rect = el.getBoundingClientRect();
        const baseFontSize = parseFloat(getComputedStyle(el).fontSize);
        const textChildren = Array.from(el.querySelectorAll('*')).filter(
          (child) => child.childElementCount === 0 && (child.textContent || '').trim().length > 0
        );
        const textFontSizes = textChildren.map((child) => parseFloat(getComputedStyle(child).fontSize));
        const minFontSize = Math.min(baseFontSize, ...(textFontSizes.length ? textFontSizes : [baseFontSize]));

        const bg = effectiveBg(el);
        const textNodes = textChildren.length > 0 ? textChildren : [el];
        const ratios = textNodes.map((node) => contrastRatio(parseRgba(getComputedStyle(node).color), effectiveBg(node)));
        const minContrast = Math.min(...ratios);

        return {
          phrase,
          found: true,
          left: rect.left,
          right: rect.right,
          minFontSize,
          minContrast: Math.round(minContrast * 100) / 100,
        };
      });

      const sw = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
      const iw = window.innerWidth;
      const ih = window.innerHeight;
      const fixedOut = [];
      const overflowEls = [];
      const isContainedByScrollOrClip = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body && p !== document.documentElement) {
          if (p.tagName !== 'MAIN' && p.id !== 'hero-scene' && !p.classList.contains('pin-spacer')) {
            const ox = getComputedStyle(p).overflowX;
            if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true;
          }
          p = p.parentElement;
        }
        return false;
      };
      for (const el of document.querySelectorAll('*')) {
        if (el === document.documentElement || el === document.body || el.tagName === 'MAIN') continue;
        if (el.closest('dialog:not([open])')) continue;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (cs.position === 'fixed') {
          if (r.left < -0.5 || r.top < -0.5 || r.right > iw + 0.5 || r.bottom > ih + 0.5) {
            fixedOut.push({
              tag: el.tagName,
              id: el.id || null,
              cls: typeof el.className === 'string' ? el.className.slice(0, 60) : null,
              left: Math.round(r.left * 10) / 10,
              top: Math.round(r.top * 10) / 10,
              right: Math.round(r.right * 10) / 10,
              bottom: Math.round(r.bottom * 10) / 10,
            });
          }
        } else if ((r.right > iw + 0.5 || (r.left < -0.5 && r.width > 2)) && !isContainedByScrollOrClip(el)) {
          overflowEls.push({
            tag: el.tagName,
            id: el.id || null,
            width: Math.round(r.width * 10) / 10,
            left: Math.round(r.left * 10) / 10,
            right: Math.round(r.right * 10) / 10,
          });
        }
      }

      reports.push({
        name: spec.name,
        expectedNotices: spec.expectedNotices,
        noticeCandidateCount: noticeCandidates.length,
        missingWorld: false,
        actionsRect: actionsRect ? { left: actionsRect.left, right: actionsRect.right } : null,
        detailsRect: detailsRect ? { left: detailsRect.left, right: detailsRect.right } : null,
        matchedNotices,
        scrollWidth: sw,
        innerWidth: iw,
        overflowEls,
        fixedOut,
      });
    }
    return reports;
  })()`);
}

function evaluateWorldChecks(vpName, route, worldReport, failures, { printEdges = true } = {}) {
  const r1 = (n) => Math.round(n * 10) / 10;
  for (const wr of worldReport) {
    if (wr.missingWorld) {
      failures.push(`${vpName} ${route}: missing world #${wr.name}`);
      continue;
    }

    if (printEdges) {
      const aStr = wr.actionsRect ? `[${r1(wr.actionsRect.left)}, ${r1(wr.actionsRect.right)}]` : 'missing';
      const dStr = wr.detailsRect ? `[${r1(wr.detailsRect.left)}, ${r1(wr.detailsRect.right)}]` : 'missing';
      const nStr = wr.matchedNotices
        .map((n) =>
          n.found
            ? `"${n.phrase}": [${r1(n.left)}, ${r1(n.right)}] (font=${r1(n.minFontSize)}px, contrast=${n.minContrast}:1)`
            : `"${n.phrase}": missing`
        )
        .join('; ');
      console.log(
        `  [${vpName} ${wr.name}] notices=${wr.noticeCandidateCount}/${wr.expectedNotices} | actions=${aStr} | details=${dStr} | ${nStr}`
      );
    }

    if (wr.noticeCandidateCount < wr.expectedNotices) {
      failures.push(
        `${vpName} ${route} (${wr.name}): found ${wr.noticeCandidateCount} notice(s), expected at least ${wr.expectedNotices}`
      );
    }

    if (!wr.actionsRect || !wr.detailsRect) {
      failures.push(`${vpName} ${route} (${wr.name}): missing actions or details panel`);
    } else if (
      Math.abs(wr.actionsRect.left - wr.detailsRect.left) > 2 ||
      Math.abs(wr.actionsRect.right - wr.detailsRect.right) > 2
    ) {
      failures.push(
        `${vpName} ${route} (${wr.name}): actions [${wr.actionsRect.left}, ${wr.actionsRect.right}] != details [${wr.detailsRect.left}, ${wr.detailsRect.right}]`
      );
    }

    for (const n of wr.matchedNotices) {
      if (!n.found) {
        failures.push(`${vpName} ${route} (${wr.name}): missing mandatory notice "${n.phrase}"`);
        continue;
      }
      if (wr.actionsRect) {
        if (
          Math.abs(n.left - wr.actionsRect.left) > 2 ||
          Math.abs(n.right - wr.actionsRect.right) > 2
        ) {
          failures.push(
            `${vpName} ${route} (${wr.name}): notice "${n.phrase}" [${n.left}, ${n.right}] != actions [${wr.actionsRect.left}, ${wr.actionsRect.right}]`
          );
        }
      }
      if (n.minFontSize < 12) {
        failures.push(
          `${vpName} ${route} (${wr.name}): notice "${n.phrase}" computed font-size ${n.minFontSize}px < 12px`
        );
      }
      if (n.minContrast < 4.5) {
        failures.push(
          `${vpName} ${route} (${wr.name}): notice "${n.phrase}" computed contrast ${n.minContrast}:1 < 4.5:1`
        );
      }
    }

    if (wr.scrollWidth > wr.innerWidth) {
      failures.push(
        `${vpName} ${route} (${wr.name}): scrollWidth (${wr.scrollWidth}) > innerWidth (${wr.innerWidth})`
      );
    }
    if (wr.overflowEls && wr.overflowEls.length > 0) {
      failures.push(
        `${vpName} ${route} (${wr.name}): element(s) wider than viewport (${wr.innerWidth}px): ${JSON.stringify(wr.overflowEls.slice(0, 3))}`
      );
    }
    if (wr.fixedOut.length > 0) {
      failures.push(
        `${vpName} ${route} (${wr.name}): fixed element(s) outside viewport ${JSON.stringify(wr.fixedOut)}`
      );
    }
  }
}

async function runInteractionOverflowChecks(cdp, vpName, failures) {
  const steps = await cdp.eval(`(async () => {
    const out = [];
    const snap = (step) => ({
      step,
      scrollX: window.scrollX,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    });

    const ratify = document.querySelector('#ratify');
    if (ratify) {
      ratify.scrollIntoView({ behavior: 'instant', block: 'start' });
      await new Promise((r) => setTimeout(r, 250));
    }
    out.push(snap('scroll_to_ratify'));

    const rec = document.querySelector('#ratify-recording');
    let playBtn = null;
    if (rec) {
      rec.scrollIntoView({ behavior: 'instant', block: 'center' });
      for (let i = 0; i < 20; i++) {
        playBtn = rec.querySelector('.ap-play-button, .ap-playback-button');
        if (playBtn) break;
        await new Promise((r) => setTimeout(r, 150));
      }
      if (playBtn) {
        playBtn.click();
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    out.push(snap('press_play'));

    const moreBtn = document.querySelector('#ratify [data-more-trigger="true"]');
    if (moreBtn) {
      if (moreBtn.getAttribute('aria-expanded') !== 'true') {
        moreBtn.click();
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    out.push(snap('open_more'));
    if (moreBtn && moreBtn.getAttribute('aria-expanded') === 'true') {
      moreBtn.click();
      await new Promise((r) => setTimeout(r, 100));
    }

    const detailsBtn = document.querySelector('#ratify [data-project-details] button[aria-expanded]');
    if (detailsBtn) {
      if (detailsBtn.getAttribute('aria-expanded') === 'true') {
        detailsBtn.click();
        await new Promise((r) => setTimeout(r, 100));
      }
      detailsBtn.click();
      await new Promise((r) => setTimeout(r, 150));
    }
    out.push(snap('expand_details'));

    const iacTrigger = document.querySelector('#iac-verifier button[aria-label="Open full-size visual proof image"]');
    if (iacTrigger) {
      iacTrigger.scrollIntoView({ behavior: 'instant', block: 'center' });
      await new Promise((r) => setTimeout(r, 150));
      iacTrigger.click();
      await new Promise((r) => setTimeout(r, 200));
    }
    out.push(snap('open_iac_dialog'));

    const dlg = document.querySelector('dialog[aria-label="Full-size Z3 visual proof"]');
    if (dlg && dlg.open) {
      dlg.close();
      await new Promise((r) => setTimeout(r, 100));
    }

    return out;
  })()`);

  for (const s of steps) {
    console.log(
      `  [${vpName} interaction:${s.step}] scrollX=${s.scrollX}, scrollWidth=${s.scrollWidth}, innerWidth=${s.innerWidth}`
    );
    if (s.scrollX !== 0 || s.scrollWidth > s.innerWidth) {
      failures.push(
        `${vpName} interaction:${s.step}: horizontal overflow detected (scrollX=${s.scrollX}, scrollWidth=${s.scrollWidth}, innerWidth=${s.innerWidth})`
      );
    }
  }
}

async function findVisibleHtmlEntities(cdp) {
  return cdp.eval(`(() => {
    const matches = document.body.innerText.match(/&[a-z]+;/g);
    return matches ? Array.from(new Set(matches)) : [];
  })()`);
}

const PLAIN_WORDS_COLLECTOR_JS = `
  const collectPlainWordsIn = (root, out, excludeClosestSelector = null) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      if (excludeClosestSelector && el.closest(excludeClosestSelector)) continue;
      const hasDirectPlainText = Array.from(el.childNodes).some(
        (n) => n.nodeType === 3 && /In plain words:/i.test(n.textContent || '')
      );
      if (!hasDirectPlainText) continue;
      const fontSize = parseFloat(getComputedStyle(el).fontSize);
      const childSizes = Array.from(el.querySelectorAll('*'))
        .filter((c) => (c.textContent || '').trim().length > 0)
        .map((c) => parseFloat(getComputedStyle(c).fontSize));
      const minFontSize = Math.min(fontSize, ...(childSizes.length ? childSizes : [fontSize]));
      out.push({
        text: (el.textContent || '').trim().slice(0, 80),
        fontSize: Math.round(minFontSize * 100) / 100,
      });
    }
  };
`;

async function measureVisiblePlainWords(cdp) {
  return cdp.eval(`(() => {
    ${PLAIN_WORDS_COLLECTOR_JS}
    const items = [];
    collectPlainWordsIn(document, items);
    return items;
  })()`);
}

function evaluatePlainWordsChecks(vpName, route, items, failures, { requireNonEmpty = true } = {}) {
  if (requireNonEmpty && items.length === 0) {
    failures.push(`${vpName} ${route}: found 0 "In plain words:" elements`);
    return;
  }
  for (const item of items) {
    if (item.fontSize < 12) {
      failures.push(
        `${vpName} ${route}: "In plain words:" element computed font-size ${item.fontSize}px < 12px ("${item.text}")`
      );
    }
  }
}

async function runSelfTest(cdp) {
  console.log('=== CHECK-PROJECT-LAYOUT SELF-TEST MODE ===');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
  await new Promise((r) => setTimeout(r, 1800));

  const faults = [
    {
      name: '40px margin-left on action row',
      pattern: /actions .* != details|notice .* != actions/,
      inject: `(() => {
        const el = document.querySelector('#edge-cloud [data-project-actions]');
        if (!el) throw new Error('missing action row');
        el.dataset.__origMl = el.style.marginLeft;
        el.style.marginLeft = '40px';
      })()`,
      revert: `(() => {
        const el = document.querySelector('#edge-cloud [data-project-actions]');
        if (el) el.style.marginLeft = el.dataset.__origMl || '';
      })()`,
    },
    {
      name: '3000px-wide div',
      pattern: /scrollWidth .* > innerWidth|element\(s\) wider than viewport/,
      inject: `(() => {
        const d = document.createElement('div');
        d.id = '__st_wide';
        d.style.width = '3000px';
        d.style.height = '10px';
        document.body.appendChild(d);
      })()`,
      revert: `(() => { document.querySelector('#__st_wide')?.remove(); })()`,
    },
    {
      name: 'position:fixed; left:-50px div',
      pattern: /fixed element\(s\) outside viewport/,
      inject: `(() => {
        const d = document.createElement('div');
        d.id = '__st_fixed';
        d.style.position = 'fixed';
        d.style.left = '-50px';
        d.style.top = '10px';
        d.style.width = '40px';
        d.style.height = '40px';
        document.body.appendChild(d);
      })()`,
      revert: `(() => { document.querySelector('#__st_fixed')?.remove(); })()`,
    },
    {
      name: '10px font on a notice',
      pattern: /computed font-size 10px < 12px/,
      inject: `(() => {
        const el = document.querySelector('#ratify div.w-full.rounded-md.border.font-mono');
        if (!el) throw new Error('missing ratify notice');
        el.dataset.__origFs = el.style.fontSize;
        el.style.fontSize = '10px';
      })()`,
      revert: `(() => {
        const el = document.querySelector('#ratify div.w-full.rounded-md.border.font-mono');
        if (el) el.style.fontSize = el.dataset.__origFs || '';
      })()`,
    },
    {
      name: 'visible "&nearr;" entity text',
      pattern: /visible HTML entity text found .*&nearr;/,
      inject: `(() => {
        const d = document.createElement('div');
        d.id = '__st_entity';
        d.textContent = '&nearr;';
        document.body.appendChild(d);
      })()`,
      revert: `(() => { document.querySelector('#__st_entity')?.remove(); })()`,
    },
    {
      name: '10px font on an "In plain words:" element',
      pattern: /"In plain words:" element computed font-size 10px < 12px/,
      inject: `(async () => {
        const btn = document.querySelector('#ratify [data-project-details] button[aria-expanded]');
        if (!btn) throw new Error('missing ratify details button');
        if (btn.getAttribute('aria-expanded') !== 'true') {
          btn.click();
          await new Promise((r) => setTimeout(r, 100));
        }
        const el = Array.from(document.querySelectorAll('#ratify [data-project-details] *')).find(
          (node) =>
            node.tagName !== 'SCRIPT' &&
            node.tagName !== 'STYLE' &&
            Array.from(node.childNodes).some(
              (n) => n.nodeType === 3 && /In plain words:/i.test(n.textContent || '')
            )
        );
        if (!el) throw new Error('missing "In plain words:" element in ratify details');
        el.dataset.__origFs = el.style.fontSize;
        el.style.fontSize = '10px';
      })()`,
      revert: `(async () => {
        const panel = document.querySelector('#ratify [data-project-details]');
        if (panel) {
          const el = Array.from(panel.querySelectorAll('*')).find((node) => node.dataset.__origFs !== undefined);
          if (el) {
            el.style.fontSize = el.dataset.__origFs || '';
            delete el.dataset.__origFs;
          }
          const btn = panel.querySelector('button[aria-expanded="true"]');
          if (btn) {
            btn.click();
            await new Promise((r) => setTimeout(r, 80));
          }
        }
      })()`,
    },
  ];

  let allDetected = true;
  for (const fault of faults) {
    await cdp.eval(fault.inject);
    const reports = await measureDesktopWorlds(cdp);
    const faultFailures = [];
    evaluateWorldChecks('1280px', '/', reports, faultFailures, { printEdges: false });
    const entities = await findVisibleHtmlEntities(cdp);
    if (entities.length > 0) {
      faultFailures.push(`1280px /: visible HTML entity text found ${JSON.stringify(entities)}`);
    }
    const plainWordsItems = await measureVisiblePlainWords(cdp);
    evaluatePlainWordsChecks('1280px', '/', plainWordsItems, faultFailures, { requireNonEmpty: false });
    await cdp.eval(fault.revert);

    const matched = faultFailures.filter((f) => fault.pattern.test(f));
    if (matched.length > 0) {
      console.log(`[SELF-TEST PASS] Detected "${fault.name}" -> ${matched[0]}`);
    } else {
      console.error(`[SELF-TEST FAIL] Missed "${fault.name}". Failures seen: ${JSON.stringify(faultFailures)}`);
      allDetected = false;
    }
  }

  if (!allDetected) {
    process.exitCode = 1;
  } else {
    console.log(`>>> ALL ${faults.length} SELF-TEST FAULTS DETECTED <<<`);
  }
}

async function main() {
  if (!fs.existsSync(path.join(ROOT, '.next'))) {
    console.error('ERROR: .next directory missing. Run "npm run build" first.');
    process.exit(1);
  }
  if (!fs.existsSync(CHROME_PATH)) {
    console.error(`ERROR: Chrome executable not found at ${CHROME_PATH}`);
    process.exit(1);
  }

  console.log('=== PROJECT LAYOUT VERIFICATION (375px, 1280px, 1440px & 1920px) ===');
  const serverProc = cp.spawn('cmd.exe', ['/c', `npx next start -p ${PORT}`], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-layout-'));
  let chromeProc = null;
  let cdp = null;

  const cleanup = () => {
    try { cdp?.close(); } catch {}
    try { if (chromeProc?.pid) cp.execSync(`taskkill /pid ${chromeProc.pid} /f /t`, { stdio: 'ignore' }); } catch {}
    try { if (serverProc?.pid) cp.execSync(`taskkill /pid ${serverProc.pid} /f /t`, { stdio: 'ignore' }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };

  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 400));
      try {
        const res = await fetchUrl(`${BASE_URL}/`);
        if (res.status === 200) { ready = true; break; }
      } catch {}
    }
    if (!ready) throw new Error('Production server failed to start');

    chromeProc = cp.spawn(
      CHROME_PATH,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    let pageTarget = null;
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 300));
      try {
        const list = await fetch(`http://localhost:${CDP_PORT}/json/list`).then((r) => r.json());
        pageTarget = list.find((t) => t.type === 'page');
        if (pageTarget) break;
      } catch {}
    }
    if (!pageTarget) throw new Error('Chrome CDP target not found');

    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    const capturedErrors = [];
    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params.type === 'error') {
        const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
        capturedErrors.push(text);
      }
    });
    cdp.on('Runtime.exceptionThrown', (params) => {
      const text =
        params.exceptionDetails?.exception?.description ||
        params.exceptionDetails?.text ||
        'Unknown runtime exception';
      capturedErrors.push(text);
    });
    cdp.on('Log.entryAdded', (params) => {
      if (params.entry?.level === 'error') {
        capturedErrors.push(params.entry.text || '');
      }
    });

    if (SELF_TEST) {
      await runSelfTest(cdp);
      return;
    }

    const viewports = [
      { name: '375px', width: 375, height: 667, isMobile: true, routes: ['/', '/skip'], checkDesktopWorlds: false },
      { name: '1280px', width: 1280, height: 720, isMobile: false, routes: ['/'], checkDesktopWorlds: true },
      { name: '1440px', width: 1440, height: 900, isMobile: false, routes: ['/', '/skip'], checkDesktopWorlds: true },
      { name: '1920px', width: 1920, height: 1080, isMobile: false, routes: ['/'], checkDesktopWorlds: true },
    ];
    const failures = [];

    for (const vp of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 2,
        mobile: vp.isMobile,
      });

      for (const route of vp.routes) {
        const failCountBefore = failures.length;
        capturedErrors.length = 0;
        await cdp.send('Page.navigate', { url: `${BASE_URL}${route}` });
        await new Promise((r) => setTimeout(r, 1800));

        await cdp.eval(`(async () => {
          const h = document.body.scrollHeight;
          for (let y = 0; y <= h; y += 500) {
            window.scrollTo(0, y);
            await new Promise(r => setTimeout(r, 150));
          }
          const iacEl = document.querySelector('#iac-verifier');
          if (iacEl) {
            iacEl.scrollIntoView();
            await new Promise(r => setTimeout(r, 800));
          }
          const ratifyEl = document.querySelector('#ratify');
          if (ratifyEl) {
            ratifyEl.scrollIntoView();
            await new Promise(r => setTimeout(r, 300));
          }
          const edgeEl = document.querySelector('#edge-cloud');
          if (edgeEl) {
            edgeEl.scrollIntoView();
            await new Promise(r => setTimeout(r, 300));
          }
          window.scrollTo(0, 0);
          await new Promise(r => setTimeout(r, 300));
        })()`);

        const result = await cdp.eval(`(async () => {
          const actionGroups = Array.from(document.querySelectorAll('[data-project-actions]')).map(el => ({
            projectId: el.getAttribute('data-project-actions'),
            primaryCount: el.querySelectorAll('[data-primary-action="true"]').length,
            hasMore: Boolean(el.querySelector('[data-more-trigger="true"]')),
          }));

          const emptyHeadings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(h => h.textContent.trim().length === 0).length;

          const emptyBulletHeadings = Array.from(document.querySelectorAll('[id^="sidequest-"] span')).filter(sp => {
            const t = sp.textContent.trim();
            if (!/^[123]\\.\\s+/.test(t)) return false;
            const sibling = sp.nextElementSibling;
            return !sibling || sibling.textContent.trim().length === 0;
          }).map(sp => sp.textContent.trim());

          const detailsButtons = Array.from(document.querySelectorAll('[data-project-details] button[aria-expanded]'));
          const collapsedByDefault = detailsButtons.every(b => b.getAttribute('aria-expanded') === 'false');

          const forbiddenRe = /artifacts\\/|D:\\/|D:\\\\|file:\\/\\/\\//i;
          const entityRe = /&[a-z]+;/g;
          const bodyTextBeforeExpand = document.body.innerText;
          const forbiddenBefore = forbiddenRe.test(bodyTextBeforeExpand);
          const initialEntityMatches = bodyTextBeforeExpand.match(entityRe) || [];
          const entitiesFound = new Set(initialEntityMatches);
          let entityMatchCount = initialEntityMatches.length;

          let noticesOk = false;
          let noticeDetail = {};
          let edgeCardDemoTitle = null;
          if (location.pathname === '/') {
            const ratifyEl = document.querySelector('#ratify');
            const iacEl = document.querySelector('#iac-verifier');
            const edgeEl = document.querySelector('#edge-cloud');
            const ratifyText = ratifyEl?.textContent || '';
            const iacText = iacEl?.textContent || '';
            const edgeText = edgeEl?.textContent || '';
            const hasRatifyNotice = ratifyText.includes('not a performance benchmark');
            const hasIacTag = iacText.includes('GCP Auto-Repair: Not supported');
            const hasIacModelNote = iacText.toLowerCase().includes('this is a model, not the tool');
            const hasEdgeNote = edgeText.includes('Free-tier demo. The backend may be asleep');
            noticeDetail = { hasRatifyNotice, hasIacTag, hasIacModelNote, hasEdgeNote };
            noticesOk = hasRatifyNotice && hasIacTag && hasIacModelNote && hasEdgeNote;
            const edgeMoreBtn = document.querySelector('#scenario-select button[aria-controls="scenario-more-edge-cloud"]');
            const wasEdgeMoreOpen = edgeMoreBtn?.getAttribute('aria-expanded') === 'true';
            if (edgeMoreBtn && !wasEdgeMoreOpen) {
              edgeMoreBtn.click();
              await new Promise(r => setTimeout(r, 80));
            }
            const edgeCardDemo = document.querySelector('#scenario-select [data-project-actions="edge-cloud"] a[title]');
            edgeCardDemoTitle = edgeCardDemo ? edgeCardDemo.getAttribute('title') : null;
            if (edgeMoreBtn && !wasEdgeMoreOpen) {
              edgeMoreBtn.click();
              await new Promise(r => setTimeout(r, 50));
            }
          } else {
            const ratifyText = document.querySelector('#project-ratify')?.textContent || '';
            const iacText = document.querySelector('#project-iac-verifier')?.textContent || '';
            const edgeText = document.querySelector('#project-edge-cloud')?.textContent || '';
            const hasRatifyNotice = ratifyText.includes('not a throughput benchmark');
            const hasIacTag = iacText.includes('GCP Auto-Repair: Not supported');
            const hasEdgeNote = edgeText.includes('Free-tier demo. The backend may be asleep');
            noticeDetail = { hasRatifyNotice, hasIacTag, hasEdgeNote };
            noticesOk = hasRatifyNotice && hasIacTag && hasEdgeNote;
          }

          // Expand all ProjectDetails panels and verify tabs + no forbidden paths, HTML entities, or <12px "In plain words:" text
          ${PLAIN_WORDS_COLLECTOR_JS}
          const plainWords = [];
          collectPlainWordsIn(document, plainWords, '[data-project-details]');

          let forbiddenAfter = false;
          for (const btn of detailsButtons) {
            btn.click();
            await new Promise(r => setTimeout(r, 80));
            const panelRoot = btn.closest('[data-project-details]');
            const tabs = Array.from(panelRoot.querySelectorAll('[role="tab"]'));
            if (tabs.length === 0) {
              collectPlainWordsIn(panelRoot, plainWords);
            } else {
              for (const tab of tabs) {
                tab.click();
                await new Promise(r => setTimeout(r, 50));
                if (forbiddenRe.test(panelRoot.innerText)) forbiddenAfter = true;
                const tabMatches = panelRoot.innerText.match(entityRe) || [];
                entityMatchCount += tabMatches.length;
                for (const m of tabMatches) entitiesFound.add(m);
                collectPlainWordsIn(panelRoot, plainWords);
              }
            }
          }

          // Open every More menu briefly so visible menu items are checked for raw HTML entities too
          const moreTriggers = Array.from(document.querySelectorAll('[data-more-trigger="true"]'));
          for (const trg of moreTriggers) {
            trg.click();
            await new Promise(r => setTimeout(r, 50));
            const moreMatches = document.body.innerText.match(entityRe) || [];
            entityMatchCount += moreMatches.length;
            for (const m of moreMatches) entitiesFound.add(m);
            if (trg.getAttribute('aria-expanded') === 'true') {
              trg.click();
              await new Promise(r => setTimeout(r, 30));
            }
          }

          return {
            actionGroups,
            emptyHeadings,
            emptyBulletHeadings,
            detailsCount: detailsButtons.length,
            collapsedByDefault,
            forbidden: forbiddenBefore || forbiddenAfter,
            htmlEntities: Array.from(entitiesFound),
            entityMatchCount,
            noticesOk,
            noticeDetail,
            edgeCardDemoTitle,
            plainWords,
          };
        })()`);

        const badActions = result.actionGroups.filter((g) => g.primaryCount > 3 || g.primaryCount === 0);
        if (badActions.length > 0) {
          failures.push(`${vp.name} ${route}: invalid primary button counts ${JSON.stringify(badActions)}`);
        }
        if (result.emptyHeadings > 0) {
          failures.push(`${vp.name} ${route}: found ${result.emptyHeadings} empty heading(s)`);
        }
        if (result.emptyBulletHeadings.length > 0) {
          failures.push(`${vp.name} ${route}: empty side-quest bullet headings ${JSON.stringify(result.emptyBulletHeadings)}`);
        }
        if (!result.collapsedByDefault) {
          failures.push(`${vp.name} ${route}: ProjectDetails not collapsed by default`);
        }
        if (result.forbidden) {
          failures.push(`${vp.name} ${route}: forbidden local path text found`);
        }
        if (result.htmlEntities.length > 0) {
          failures.push(`${vp.name} ${route}: visible HTML entity text found ${JSON.stringify(result.htmlEntities)}`);
        }
        if (!result.noticesOk) {
          failures.push(`${vp.name} ${route}: required Step 3 notice missing (${JSON.stringify(result.noticeDetail)})`);
        }
        if (route === '/' && result.edgeCardDemoTitle !== 'Free-tier demo; may be asleep') {
          failures.push(`${vp.name} ${route}: Edge-Cloud Live Demo title attribute mismatch (${result.edgeCardDemoTitle})`);
        }
        evaluatePlainWordsChecks(vp.name, route, result.plainWords, failures, { requireNonEmpty: true });
        const minPlainFont = result.plainWords.length
          ? Math.min(...result.plainWords.map((i) => i.fontSize))
          : 0;

        if (vp.checkDesktopWorlds && route === '/') {
          const worldReport = await measureDesktopWorlds(cdp);
          evaluateWorldChecks(vp.name, route, worldReport, failures, { printEdges: true });

          if (vp.width === 1280 || vp.width === 1920) {
            await runInteractionOverflowChecks(cdp, vp.name, failures);
          }

          // Ratify player: click play, wait 8s, assert no console errors containing WebAssembly or Content Security Policy
          const errCursor = capturedErrors.length;
          const playClicked = await cdp.eval(`(async () => {
            const rec = document.querySelector('#ratify-recording');
            if (!rec) return { ok: false, reason: 'missing #ratify-recording' };
            rec.scrollIntoView({ behavior: 'instant', block: 'center' });
            let playBtn = null;
            for (let i = 0; i < 25; i++) {
              playBtn = rec.querySelector('.ap-play-button, .ap-playback-button');
              if (playBtn) break;
              await new Promise(r => setTimeout(r, 200));
            }
            if (!playBtn) return { ok: false, reason: 'missing play button' };
            playBtn.click();
            return { ok: true };
          })()`);
          if (!playClicked.ok) {
            failures.push(`${vp.name} ${route}: Ratify player failed to click play (${playClicked.reason})`);
          } else {
            await new Promise((r) => setTimeout(r, 8000));
            const newErrors = capturedErrors.slice(errCursor);
            const allPlayerErrors = [...capturedErrors.slice(0, errCursor), ...newErrors].filter((msg) =>
              /WebAssembly|Content Security Policy/i.test(msg)
            );
            if (allPlayerErrors.length > 0) {
              failures.push(
                `${vp.name} ${route}: Ratify player WebAssembly/CSP errors: ${JSON.stringify(allPlayerErrors)}`
              );
            }
          }
        }

        const routeFailed = failures.length > failCountBefore;
        console.log(
          `[${routeFailed ? 'FAIL' : 'PASS'}] ${vp.name} ${route}: ` +
          `actionGroups=${result.actionGroups.length} (maxPrimary=${Math.max(...result.actionGroups.map((g) => g.primaryCount))}), ` +
          `details=${result.detailsCount} (collapsed=${result.collapsedByDefault}), ` +
          `plainWords=${result.plainWords.length} (minFont=${minPlainFont}px), ` +
          `emptyHeadings=${result.emptyHeadings}, forbiddenText=${result.forbidden}, entities=${result.entityMatchCount}, noticesOk=${result.noticesOk}` +
          (vp.checkDesktopWorlds && route === '/' ? `, desktopWorldChecks=${routeFailed ? 'FAIL' : 'OK'}` : '')
        );
      }
    }

    if (failures.length > 0) {
      console.error('LAYOUT CHECK FAILURES:');
      failures.forEach((f) => console.error(`  - ${f}`));
      process.exitCode = 1;
    } else {
      console.log('>>> ALL PROJECT LAYOUT CHECKS PASSED <<<');
    }
  } finally {
    cleanup();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
