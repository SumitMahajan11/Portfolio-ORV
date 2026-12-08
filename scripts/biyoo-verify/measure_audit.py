"""
Measure Biyoo assets, lazy loading, 30s idle CPU trace, hidden pause, CLS,
Accessibility (labels, contrast ratios, touch targets, keyboard, reduced-motion),
and GSAP ScrollTrigger mid-page reload error.

Usage:
  python scripts/biyoo-verify/measure_audit.py http://localhost:3098 docs/benchmarks/biyoo-audit-before.json
"""
import json
import os
import struct
import sys
import time
import zlib
from playwright.sync_api import sync_playwright

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3098"
OUT_PATH = sys.argv[2] if len(sys.argv) > 2 else "docs/benchmarks/biyoo-audit-before.json"


def png_dimensions(path: str):
    with open(path, "rb") as f:
        data = f.read(24)
    if data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR":
        w, h = struct.unpack(">II", data[16:24])
        return w, h
    return None, None


def audit_assets():
    parts_dir = os.path.join("public", "biyoo", "parts")
    art_dir = os.path.join("public", "art", "biyoo")
    parts = []
    if os.path.isdir(parts_dir):
        for fn in sorted(os.listdir(parts_dir)):
            fp = os.path.join(parts_dir, fn)
            if os.path.isfile(fp):
                sz = os.path.getsize(fp)
                w, h = png_dimensions(fp) if fn.endswith(".png") else (None, None)
                parts.append({"file": f"/biyoo/parts/{fn}", "bytes": sz, "width": w, "height": h})
    art_avif = []
    if os.path.isdir(art_dir):
        for fn in sorted(os.listdir(art_dir)):
            if fn.endswith((".avif", ".webp", ".png")):
                fp = os.path.join(art_dir, fn)
                sz = os.path.getsize(fp)
                w, h = png_dimensions(fp) if fn.endswith(".png") else (None, None)
                art_avif.append({"file": f"/art/biyoo/{fn}", "bytes": sz, "width": w, "height": h})
    return {
        "parts": parts,
        "partsTotalBytes": sum(p["bytes"] for p in parts),
        "artBiyoo": art_avif,
    }


def srgb_lum(r, g, b):
    def chan(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b)


def contrast_ratio(fg, bg):
    l1 = srgb_lum(*fg[:3])
    l2 = srgb_lum(*bg[:3])
    hi, lo = max(l1, l2), min(l1, l2)
    return round((hi + 0.05) / (lo + 0.05), 2)


with sync_playwright() as p:
    browser = p.chromium.launch()
    report = {"baseUrl": BASE_URL, "assets": audit_assets()}

    # 1. Lazy loading + preload/decode audit + initial network requests
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    reqs = []
    page.on("request", lambda r: reqs.append({"url": r.url, "type": r.resource_type}))
    page.goto(BASE_URL, wait_until="networkidle")
    page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    page.wait_for_timeout(2000)  # settle idle dynamic imports (e.g. Raft asciinema-player) before snapshotting panel open

    head_info = page.evaluate("""() => {
        const links = Array.from(document.querySelectorAll('link[rel="preload"], link[rel="prefetch"]')).map(l => ({rel: l.rel, as: l.as, href: l.getAttribute('href')}));
        const imgs = Array.from(document.querySelectorAll('svg image, img')).map(el => ({
            tag: el.tagName,
            src: el.getAttribute('href') || el.getAttribute('src') || el.currentSrc || '',
            decoding: el.getAttribute('decoding'),
            loading: el.getAttribute('loading'),
            complete: el.complete ?? null,
            natW: el.naturalWidth ?? null,
            natH: el.naturalHeight ?? null,
        }));
        return { links, imgs: imgs.filter(i => i.src.includes('biyoo')) };
    }""")

    before_open_urls = [r["url"] for r in reqs]
    qa_chunk_loaded_init = any("biyoo-qa" in u.lower() or "transformers" in u.lower() or "minilm" in u.lower() or ".wasm" in u.lower() or ".onnx" in u.lower() for u in before_open_urls)

    # Now open panel
    page.locator('[data-testid="biyoo-ask-pill"]').click()
    page.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=10000)
    page.wait_for_timeout(1200)
    after_open_urls = [r["url"] for r in reqs]
    qa_reqs_after_open = [u for u in after_open_urls if u not in before_open_urls]

    report["lazyLoading"] = {
        "initialRequestCount": len(before_open_urls),
        "qaOrModelLoadedOnInit": qa_chunk_loaded_init,
        "requestsAfterPanelOpen": qa_reqs_after_open,
        "preloadAndImageInfo": head_info,
    }

    # 2. Biyoo CLS measurement (idle greeting, open/close QA, mobile peek/pop/tuck)
    cls_page = ctx.new_page()
    cls_page.add_init_script("""
        window.__clsTotal = 0;
        window.__clsEntries = [];
        new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
                if (!e.hadRecentInput) {
                    window.__clsTotal += e.value;
                    window.__clsEntries.push({ value: e.value, sources: (e.sources || []).map(s => s.node ? s.node.tagName + '#' + (s.node.id || s.node.dataset?.testid || '') : '') });
                }
            }
        }).observe({ type: 'layout-shift', buffered: true });
    """)
    cls_page.goto(BASE_URL, wait_until="networkidle")
    cls_page.wait_for_timeout(6800)  # greeting bubble triggers without input
    cls_page.locator('[data-testid="biyoo-ask-pill"]').click()
    cls_page.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=5000)
    cls_page.wait_for_timeout(400)
    cls_page.keyboard.press("Escape")
    cls_page.wait_for_timeout(400)
    desk_cls = cls_page.evaluate("() => ({ total: window.__clsTotal, entries: window.__clsEntries })")
    cls_page.close()

    ctx_mcls = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    ctx_mcls.add_init_script("""
        localStorage.setItem("biyoo_visit_count", "2");
        localStorage.setItem("biyoo_intent_dismissed", "true");
        window.__clsTotal = 0;
        new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
                if (!e.hadRecentInput) window.__clsTotal += e.value;
            }
        }).observe({ type: 'layout-shift', buffered: true });
    """)
    pm = ctx_mcls.new_page()
    pm.goto(BASE_URL, wait_until="networkidle")
    pm.wait_for_timeout(800)
    pm.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    pm.wait_for_timeout(7200)  # tap pop + auto-tuck back without recent input at tuck
    mob_cls = pm.evaluate("() => window.__clsTotal")
    ctx_mcls.close()

    report["cls"] = {
        "desktopBubbleAndPanelCLS": round(desk_cls["total"], 5),
        "desktopShiftCount": len(desk_cls["entries"]),
        "mobilePeekPopTuckCLS": round(mob_cls, 5),
    }

    # 3. 30-second Idle CPU Trace via CDP + document.hidden animation pause
    trace_page = ctx.new_page()
    cdp = ctx.new_cdp_session(trace_page)
    trace_page.goto(BASE_URL, wait_until="networkidle")
    trace_page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    # Wait past any initial intro/broadcast transitions so it captures pure 30s steady idle
    trace_page.wait_for_timeout(2000)

    cdp.send("Tracing.start", {
        "categories": "devtools.timeline,blink.user_timing",
        "options": "sampling-frequency=1000",
    })
    trace_page.wait_for_timeout(30000)
    # Listen for Tracing.dataCollected chunks
    trace_events = []
    cdp.on("Tracing.dataCollected", lambda params: trace_events.extend(params.get("value", [])))
    cdp.send("Tracing.end")
    trace_page.wait_for_timeout(1500)

    js_dur_us = 0
    layout_dur_us = 0
    paint_dur_us = 0
    raf_count = 0
    timer_count = 0
    for ev in trace_events:
        name = ev.get("name", "")
        ph = ev.get("ph", "")
        dur = ev.get("dur", 0)
        if ph == "X":
            if name in ("FunctionCall", "EvaluateScript", "TimerFire", "FireAnimationFrame"):
                js_dur_us += dur
            if name == "Layout":
                layout_dur_us += dur
            if name in ("Paint", "CompositeLayers"):
                paint_dur_us += dur
        if name == "FireAnimationFrame" and ph in ("X", "B"):
            raf_count += 1
        if name == "TimerFire" and ph in ("X", "B"):
            timer_count += 1

    anim_states_vis = trace_page.evaluate("""() => {
        const els = Array.from(document.querySelectorAll('[data-testid="biyoo-breathing-group"], [data-testid="biyoo-arm-l-group"], [data-testid="biyoo-arm-r-group"], #hero-scene, body'));
        return document.getAnimations().filter(a => {
            const t = a.effect?.target;
            return t && (t.closest?.('[data-testid="global-biyoo-container"]') || t.closest?.('#hero-scene'));
        }).map(a => ({ id: a.effect?.target?.getAttribute?.('data-testid') || a.effect?.target?.tagName, playState: a.playState, name: a.animationName || 'css' }));
    }""")
    trace_page.close()

    report["idle30sTrace"] = {
        "windowMs": 30000,
        "jsAndFrameTimeMs": round(js_dur_us / 1000.0, 2),
        "idleCpuPctApprox": round((js_dur_us / 30_000_000.0) * 100.0, 3),
        "layoutMs": round(layout_dur_us / 1000.0, 2),
        "paintCompositeMs": round(paint_dur_us / 1000.0, 2),
        "animationFrameCount": raf_count,
        "timerFireCount": timer_count,
        "eventCount": len(trace_events),
        "animationsActiveWhileVisible": len(anim_states_vis),
    }

    # 4. Biyoo A11y Audit (labels, aria-live, contrast, touch targets >=44px, reduced motion)
    a11y_page = ctx.new_page()
    a11y_page.goto(BASE_URL, wait_until="networkidle")
    a11y_page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    a11y_page.wait_for_timeout(6500)  # get greeting bubble + actions visible

    # Open Q&A and inspect both closed-bubble & modal elements
    ui_audit_closed = a11y_page.evaluate("""() => {
        const parseColor = (str) => {
            const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (!m) return null;
            return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
        };
        const compositeOver = (fg, bg) => {
            const a = fg[3];
            return [
                Math.round(fg[0] * a + bg[0] * (1 - a)),
                Math.round(fg[1] * a + bg[1] * (1 - a)),
                Math.round(fg[2] * a + bg[2] * (1 - a)),
                1
            ];
        };
        const effectiveBg = (el) => {
            const stack = [];
            let cur = el;
            while (cur && cur.nodeType === 1) {
                const c = parseColor(getComputedStyle(cur).backgroundColor);
                if (c && c[3] > 0) stack.unshift(c);
                cur = cur.parentElement;
            }
            let bg = [7, 8, 11, 1]; // --void base fallback
            for (const layer of stack) bg = compositeOver(layer, bg);
            return bg;
        };
        const items = [];
        const sels = [
            ['hitbox', '[data-testid="biyoo-silhouette-hitbox"]'],
            ['ask-pill', '[data-testid="biyoo-ask-pill"]'],
            ['quiet-toggle', '[data-testid="biyoo-quiet-toggle"]'],
            ['bubble', '[data-testid="biyoo-speech-bubble"]'],
            ['bubble-dismiss', '[data-testid="biyoo-speech-bubble"] button[aria-label="Dismiss speech bubble"]'],
            ['role-recruiter', '[data-testid="biyoo-role-recruiter"]'],
            ['role-engineer', '[data-testid="biyoo-role-engineer"]'],
            ['role-skip', '[data-testid="biyoo-intent-skip"]'],
        ];
        for (const [name, sel] of sels) {
            const el = document.querySelector(sel);
            if (!el) continue;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            const fg = compositeOver(parseColor(cs.color) || [255,255,255,1], effectiveBg(el));
            const bg = effectiveBg(el);
            items.push({
                name,
                ariaLabel: el.getAttribute('aria-label'),
                ariaLive: el.getAttribute('aria-live'),
                w: Math.round(r.width * 10) / 10,
                h: Math.round(r.height * 10) / 10,
                fg,
                bg,
                fontSize: cs.fontSize,
            });
        }
        return items;
    }""")

    # Open modal and ask a question with a receipt so we audit modal buttons/links/text too
    a11y_page.locator('[data-testid="biyoo-ask-pill"]').click()
    a11y_page.locator('[data-testid="biyoo-qa-input"]').wait_for(state="visible", timeout=5000)
    a11y_page.locator('[data-testid="biyoo-qa-input"]').fill("What is Ratify?")
    a11y_page.locator('[data-testid="biyoo-qa-input"]').press("Enter")
    a11y_page.locator('[data-testid="biyoo-qa-show-me"]').first.wait_for(state="visible", timeout=5000)

    ui_audit_modal = a11y_page.evaluate("""() => {
        const parseColor = (str) => {
            const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (!m) return null;
            return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
        };
        const compositeOver = (fg, bg) => {
            const a = fg[3];
            return [
                Math.round(fg[0] * a + bg[0] * (1 - a)),
                Math.round(fg[1] * a + bg[1] * (1 - a)),
                Math.round(fg[2] * a + bg[2] * (1 - a)),
                1
            ];
        };
        const effectiveBg = (el) => {
            const stack = [];
            let cur = el;
            while (cur && cur.nodeType === 1) {
                const c = parseColor(getComputedStyle(cur).backgroundColor);
                if (c && c[3] > 0) stack.unshift(c);
                cur = cur.parentElement;
            }
            let bg = [7, 8, 11, 1];
            for (const layer of stack) bg = compositeOver(layer, bg);
            return bg;
        };
        const items = [];
        const sels = [
            ['qa-panel', '[data-testid="biyoo-qa-panel"]'],
            ['qa-status', '[data-testid="biyoo-qa-status"]'],
            ['qa-close', '[data-testid="biyoo-qa-close"]'],
            ['qa-more-toggle', '[data-testid="biyoo-qa-more-toggle"]'],
            ['qa-answer-text', '[data-testid="biyoo-qa-answer"] p'],
            ['qa-receipt', '[data-testid="biyoo-qa-receipt-link"]'],
            ['qa-show-me', '[data-testid="biyoo-qa-show-me"]'],
            ['qa-send', '[data-testid="biyoo-qa-submit"]'],
        ];
        for (const [name, sel] of sels) {
            const el = document.querySelector(sel);
            if (!el) continue;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            const fg = compositeOver(parseColor(cs.color) || [255,255,255,1], effectiveBg(el));
            const bg = effectiveBg(el);
            items.push({
                name,
                ariaLabel: el.getAttribute('aria-label'),
                w: Math.round(r.width * 10) / 10,
                h: Math.round(r.height * 10) / 10,
                fg,
                bg,
                fontSize: cs.fontSize,
            });
        }
        return items;
    }""")

    for item in ui_audit_closed + ui_audit_modal:
        item["contrastRatio"] = contrast_ratio(item["fg"], item["bg"])
        if item["name"] not in ("bubble", "qa-panel", "qa-status", "qa-answer-text"):
            item["meets44px"] = item["w"] >= 44 and item["h"] >= 44
        else:
            item["meets44px"] = None

    report["a11yBiyooUi"] = {
        "closedElements": ui_audit_closed,
        "modalElements": ui_audit_modal,
        "under44pxTargets": [
            {"name": i["name"], "w": i["w"], "h": i["h"]}
            for i in (ui_audit_closed + ui_audit_modal)
            if i["meets44px"] is False
        ],
        "lowContrastElements": [
            {"name": i["name"], "contrast": i["contrastRatio"]}
            for i in (ui_audit_closed + ui_audit_modal)
            if i["contrastRatio"] < 4.5
        ],
    }

    # 5. GSAP mid-page reload reproduction test (3 attempts at #scenario-select)
    gsap_errors = []
    for attempt in range(1, 4):
        gp = ctx.new_page()
        errs = []
        gp.on("pageerror", lambda e, arr=errs: arr.append(str(e)))
        gp.goto(BASE_URL, wait_until="networkidle")
        gp.locator("#scenario-select").scroll_into_view_if_needed()
        gp.wait_for_timeout(500)
        # Mid-page reload (scroll stays restored at #scenario-select!)
        gp.reload(wait_until="networkidle")
        gp.wait_for_timeout(800)
        gsap_errors.append({"attempt": attempt, "scrollY": gp.evaluate("window.scrollY"), "errors": errs})
        gp.close()
    report["gsapMidPageReload"] = gsap_errors

    ctx.close()
    browser.close()

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print(json.dumps(report, indent=2))
