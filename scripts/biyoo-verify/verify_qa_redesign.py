import sys
import os
import time
from playwright.sync_api import sync_playwright

BASE_PROD = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3098"
SHOT_DIR = (
    sys.argv[2]
    if len(sys.argv) > 2
    else os.path.join(
        os.environ.get("TEMP", "."),
        "biyoo_qa_redesign_shots",
    )
)
os.makedirs(SHOT_DIR, exist_ok=True)


def snap(page, name: str):
    path = os.path.join(SHOT_DIR, f"{name}.png")
    page.screenshot(path=path)
    print(f"SCREENSHOT:{path}", flush=True)


def rects_overlap(a, b, pad=0):
    return not (
        a["right"] <= b["left"] + pad
        or a["left"] >= b["right"] - pad
        or a["bottom"] <= b["top"] + pad
        or a["top"] >= b["bottom"] - pad
    )


def get_geometry(page):
    return page.evaluate(
        """() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const docSw = document.documentElement.scrollWidth;
        const panel = document.querySelector('[data-testid="biyoo-qa-panel"]');
        const puppet = document.querySelector('[data-testid="biyoo-live-puppet"]');
        const messages = document.querySelector('[data-testid="biyoo-qa-messages"]');
        const input = document.querySelector('#biyoo-question-input');
        const pRect = puppet ? puppet.getBoundingClientRect() : null;
        const qRect = panel ? panel.getBoundingClientRect() : null;
        const pStyle = panel ? getComputedStyle(panel) : null;
        return {
          vw, vh, docSw,
          panelOverflowY: pStyle ? pStyle.overflowY : null,
          panelOverflowX: pStyle ? pStyle.overflowX : null,
          panelScrollW: panel ? panel.scrollWidth : 0,
          panelClientW: panel ? panel.clientWidth : 0,
          tailEdge: panel ? panel.getAttribute('data-tail-edge') : null,
          msgScrollH: messages ? messages.scrollHeight : 0,
          msgClientH: messages ? messages.clientHeight : 0,
          msgScrollW: messages ? messages.scrollWidth : 0,
          msgClientW: messages ? messages.clientWidth : 0,
          inputScrollW: input ? input.scrollWidth : 0,
          inputClientW: input ? input.clientWidth : 0,
          placeholder: input ? input.getAttribute('placeholder') : '',
          pRect: pRect ? { left: pRect.left, top: pRect.top, right: pRect.right, bottom: pRect.bottom } : null,
          qRect: qRect ? { left: qRect.left, top: qRect.top, right: qRect.right, bottom: qRect.bottom, width: qRect.width, height: qRect.height } : null,
        };
    }"""
    )


def drag_biyoo_to(page, target_x: float, target_y: float):
    # Ensure panel closed first
    if page.locator('[data-testid="biyoo-qa-panel"]').count() > 0:
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)

    p = page.evaluate(
        """() => {
        const r = document.querySelector('[data-testid="biyoo-live-puppet"]').getBoundingClientRect();
        return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    }"""
    )
    page.mouse.move(p["cx"], p["cy"])
    page.mouse.down()
    steps = 12
    for i in range(1, steps + 1):
        nx = p["cx"] + (target_x - p["cx"]) * i / steps
        ny = p["cy"] + (target_y - p["cy"]) * i / steps
        page.mouse.move(nx, ny)
        page.wait_for_timeout(14)
    page.mouse.up()
    page.wait_for_timeout(1250)  # settle after dizzy


def check_panel_in_bounds_and_non_overlapping(page, label: str):
    container = page.locator('[data-testid="global-biyoo-container"]')
    hitbox = page.locator('[data-testid="biyoo-silhouette-hitbox"]')
    is_mobile = page.evaluate("() => window.innerWidth <= 767")
    if container.get_attribute("data-biyoo-peek-tucked") == "true":
        hitbox.click(force=True)
        page.wait_for_timeout(160)
    if is_mobile:
        hitbox.dblclick(force=True)
    else:
        hitbox.click(force=True)
    page.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=8000)
    page.wait_for_timeout(320)
    g = get_geometry(page)
    q = g["qRect"]
    p = g["pRect"]
    overlaps = rects_overlap(q, p)
    clipped = q["left"] < 0 or q["top"] < 0 or q["right"] > g["vw"] + 1 or q["bottom"] > g["vh"] + 1
    overflow_x = g["docSw"] > g["vw"] or g["panelScrollW"] > g["panelClientW"] + 1
    print(
        f"[{label}] tail={g['tailEdge']} q=({q['left']:.1f},{q['top']:.1f},{q['right']:.1f},{q['bottom']:.1f}) "
        f"p=({p['left']:.1f},{p['top']:.1f},{p['right']:.1f},{p['bottom']:.1f}) "
        f"overlaps={overlaps} clipped={clipped} overflowX={overflow_x}",
        flush=True,
    )
    assert not overlaps, f"{label}: panel overlaps Biyoo: q={q}, p={p}"
    assert not clipped, f"{label}: panel clipped by viewport {g['vw']}x{g['vh']}: q={q}"
    assert not overflow_x, f"{label}: horizontal overflow docSw={g['docSw']} vw={g['vw']} panelSw={g['panelScrollW']}/{g['panelClientW']}"
    return g


with sync_playwright() as p:
    browser = p.chromium.launch()

    # ================================================================
    # PART 1: Desktop (1280x800) full Q&A interaction, A11y, Moods, 4 corners
    # ================================================================
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(BASE_PROD, wait_until="domcontentloaded")
    page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    page.wait_for_timeout(700)

    # 1. Open via click & check initial archive card visuals, avatar, status, placeholder, chips, a11y
    page.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    panel = page.locator('[data-testid="biyoo-qa-panel"]')
    panel.wait_for(state="visible", timeout=8000)
    page.wait_for_timeout(320)

    g_open = get_geometry(page)
    chip_heights = page.evaluate(
        "() => Array.from(document.querySelectorAll('[data-testid=\"biyoo-qa-chip\"]')).map(el => el.getBoundingClientRect().height)"
    )
    status_txt = page.locator('[data-testid="biyoo-qa-status"]').inner_text().strip()
    avatar_svg_count = page.locator('[data-testid="biyoo-qa-avatar"] svg').count()
    a11y = page.evaluate(
        """() => {
        const panel = document.querySelector('[data-testid="biyoo-qa-panel"]');
        const lblId = panel.getAttribute('aria-labelledby');
        const heading = lblId ? document.getElementById(lblId) : null;
        const live = document.querySelector('[data-testid="biyoo-qa-live-region"]');
        return {
          role: panel.getAttribute('role'),
          modal: panel.getAttribute('aria-modal'),
          headingText: heading ? heading.textContent.trim() : null,
          ariaLive: live ? live.getAttribute('aria-live') : null,
        };
    }"""
    )
    print(
        f"[1. open] status={status_txt!r} avatar_svgs={avatar_svg_count} placeholder={g_open['placeholder']!r} "
        f"panelOverflowY={g_open['panelOverflowY']} docSw={g_open['docSw']}/{g_open['vw']} "
        f"chip_heights={chip_heights} a11y={a11y}",
        flush=True,
    )
    assert avatar_svg_count == 1 and len(status_txt) > 0
    assert g_open["placeholder"] == "Ask about Ratify, Z3, tech, or Sumit..."
    assert g_open["panelOverflowY"] == "visible" or g_open["panelOverflowY"] == "hidden", f"Outer panel must not have scrollbar: {g_open['panelOverflowY']}"
    assert g_open["docSw"] <= g_open["vw"] and g_open["panelScrollW"] <= g_open["panelClientW"] + 1
    assert g_open["inputScrollW"] <= g_open["inputClientW"] + 2
    assert len(chip_heights) >= 4 and all(h >= 40 for h in chip_heights), f"Chips < 40px: {chip_heights}"
    assert a11y["role"] == "dialog" and a11y["modal"] == "true" and a11y["headingText"] == "Ask Biyoo" and a11y["ariaLive"] == "polite"
    snap(page, "1280-open")

    # 2. Ask via chip -> verify thinking state mid-typing -> answer + Receipt -> + chips collapse to More questions
    page.locator('[data-testid="biyoo-qa-chip"]').first.click()
    page.wait_for_timeout(120)
    thinking_expr = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-expression")
    thinking_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
    thinking_status = page.locator('[data-testid="biyoo-qa-status"]').inner_text().strip()
    page.locator('[data-testid="biyoo-qa-receipt-link"]').first.wait_for(state="visible", timeout=5000)
    page.wait_for_timeout(100)
    after_chip_expr = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-expression")
    more_toggle_visible = page.locator('[data-testid="biyoo-qa-more-toggle"]').is_visible()
    chips_collapsed = page.locator('[data-testid="biyoo-qa-chip"]').count() == 0
    receipt_href = page.locator('[data-testid="biyoo-qa-receipt-link"]').first.get_attribute("href")
    print(
        f"[2. chip-ask] mid=({thinking_state},{thinking_expr},{thinking_status!r}) after_expr={after_chip_expr} "
        f"more_toggle={more_toggle_visible} chips_collapsed={chips_collapsed} receipt_href={receipt_href!r}",
        flush=True,
    )
    assert thinking_expr == "confused" and thinking_state == "thinking"
    assert after_chip_expr in ("happy", "smug"), f"Unexpected expr after chip answer: {after_chip_expr}"
    assert more_toggle_visible and chips_collapsed and receipt_href

    # Expand "More questions" then collapse back cleanly
    page.locator('[data-testid="biyoo-qa-more-toggle"]').click()
    assert page.locator('[data-testid="biyoo-qa-chip"]').count() >= 4
    page.locator('[data-testid="biyoo-qa-more-toggle"]').click()

    # 3. Shift+Enter inserts newline without sending; Enter sends message + creates scrollable history
    inp = page.locator("#biyoo-question-input")
    inp.click()
    inp.fill("Tell me about")
    inp.press("Shift+Enter")
    inp.type("Ratify")
    val_after_shift_enter = inp.input_value()
    msg_count_before = page.locator('[data-testid="biyoo-qa-visitor-msg"]').count()
    assert "\n" in val_after_shift_enter and msg_count_before == 1, f"Shift+Enter failed: {val_after_shift_enter!r}"

    inp.press("Enter")
    page.locator('[data-testid="biyoo-qa-visitor-msg"]').nth(1).wait_for(state="visible", timeout=4000)
    # Wait for 2nd answer receipt link (typing done)
    page.wait_for_function(
        "() => document.querySelectorAll('[data-testid=\"biyoo-qa-receipt-link\"]').length >= 2",
        timeout=5000,
    )
    ratify_expr = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-expression")
    # Ask Z3 as well to ensure internal scroll triggers inside messages box
    inp.fill("Explain the IaC verifier with Z3")
    inp.press("Enter")
    page.wait_for_function(
        "() => document.querySelectorAll('[data-testid=\"biyoo-qa-answer\"]').length >= 3 && !document.querySelector('[data-testid=\"biyoo-qa-status\"]').textContent.includes('Thinking')",
        timeout=6000,
    )
    page.wait_for_timeout(100)
    g_mid = get_geometry(page)
    snap(page, "1280-mid-conversation")

    # Test no-match fallback -> deadpan mood
    inp.fill("banana spaceship xyzzy")
    inp.press("Enter")
    page.wait_for_function(
        "() => document.querySelectorAll('[data-testid=\"biyoo-qa-answer\"]').length >= 4 && !document.querySelector('[data-testid=\"biyoo-qa-status\"]').textContent.includes('Thinking')",
        timeout=6000,
    )
    page.wait_for_timeout(100)
    page.wait_for_function(
        "() => document.querySelector('[data-testid=\"biyoo-live-puppet\"]').getAttribute('data-biyoo-expression') !== 'blink'",
        timeout=2000,
    )
    fallback_expr = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-expression")
    fallback_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
    print(
        f"[3. typed+moods] shift_enter_ok=True ratify_expr={ratify_expr} fallback=({fallback_state},{fallback_expr}) "
        f"msgScroll={g_mid['msgScrollH']}/{g_mid['msgClientH']}",
        flush=True,
    )
    assert ratify_expr in ("happy", "smug")
    assert fallback_state == "deadpan" and fallback_expr == "deadpan", f"Expected deadpan on fallback, got ({fallback_state},{fallback_expr})"

    # 4. Focus trap + Escape closes + Focus returns to Biyoo
    trap_results = []
    for _ in range(15):
        page.keyboard.press("Tab")
        inside = page.evaluate(
            "() => !!document.activeElement && !!document.activeElement.closest('[data-testid=\"biyoo-qa-panel\"]')"
        )
        trap_results.append(inside)
    assert all(trap_results), f"Focus escaped Q&A modal on Tab: {trap_results}"
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)
    assert page.locator('[data-testid="biyoo-qa-panel"]').count() == 0
    focused_testid = page.evaluate("() => document.activeElement?.getAttribute('data-testid')")
    print(f"[4. a11y-focus-escape] tab_trapped={all(trap_results)} focus_returned_to={focused_testid!r}", flush=True)
    assert focused_testid == "biyoo-silhouette-hitbox"

    # 5. Drag Biyoo into all 4 viewport corners at 1280x800 and assert non-overlap + zero clipping + edge flip
    check_panel_in_bounds_and_non_overlapping(page, "1280-corner-bottom-right")
    drag_biyoo_to(page, 90, 90)
    g_tl = check_panel_in_bounds_and_non_overlapping(page, "1280-corner-top-left")
    assert g_tl["tailEdge"] == "top", f"Expected top tail when Biyoo is top-left, got {g_tl['tailEdge']}"
    snap(page, "1280-corner-flipped")

    drag_biyoo_to(page, 1180, 90)
    g_tr = check_panel_in_bounds_and_non_overlapping(page, "1280-corner-top-right")
    assert g_tr["tailEdge"] == "top"

    drag_biyoo_to(page, 90, 680)
    g_bl = check_panel_in_bounds_and_non_overlapping(page, "1280-corner-bottom-left")
    assert g_bl["tailEdge"] == "bottom"

    drag_biyoo_to(page, 1180, 680)
    g_br = check_panel_in_bounds_and_non_overlapping(page, "1280-corner-bottom-right-2")
    assert g_br["tailEdge"] == "bottom"

    ctx.close()

    # ================================================================
    # PART 2: Mobile (375x812) Q&A, zero horizontal overflow, 4 corners
    # ================================================================
    ctx_mob = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    page_mob = ctx_mob.new_page()
    page_mob.on("pageerror", lambda err: errors.append(f"mob:{err}"))
    page_mob.goto(BASE_PROD, wait_until="domcontentloaded")
    page_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    page_mob.wait_for_timeout(700)

    check_panel_in_bounds_and_non_overlapping(page_mob, "375-open")
    snap(page_mob, "375-mobile-open")
    page_mob.locator('[data-testid="biyoo-qa-chip"]').first.click()
    page_mob.locator('[data-testid="biyoo-qa-receipt-link"]').first.wait_for(state="visible", timeout=5000)
    page_mob.wait_for_timeout(150)
    g_mconv = get_geometry(page_mob)
    assert g_mconv["docSw"] <= 375 and g_mconv["msgScrollW"] <= g_mconv["msgClientW"] + 1
    snap(page_mob, "375-mobile-conversation")

    # 4 corners on 375x812
    drag_biyoo_to(page_mob, 60, 65)
    g_mtl = check_panel_in_bounds_and_non_overlapping(page_mob, "375-corner-top-left")
    assert g_mtl["tailEdge"] == "top"
    snap(page_mob, "375-mobile-corner-flipped")

    drag_biyoo_to(page_mob, 315, 65)
    check_panel_in_bounds_and_non_overlapping(page_mob, "375-corner-top-right")

    drag_biyoo_to(page_mob, 60, 720)
    check_panel_in_bounds_and_non_overlapping(page_mob, "375-corner-bottom-left")

    drag_biyoo_to(page_mob, 315, 720)
    check_panel_in_bounds_and_non_overlapping(page_mob, "375-corner-bottom-right")

    ctx_mob.close()

    # ================================================================
    # PART 2B: Narrow Mobile (360x780 & 360x640) touch layout & Q&A bounds
    # ================================================================
    def assert_narrow_mobile(vw: int, vh: int):
        ctx_n = browser.new_context(viewport={"width": vw, "height": vh}, has_touch=True, is_mobile=True)
        pn = ctx_n.new_page()
        pn.on("pageerror", lambda err: errors.append(f"mob-{vw}x{vh}:{err}"))
        pn.goto(BASE_PROD, wait_until="domcontentloaded")
        pn.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
        pn.wait_for_timeout(700)

        def collect_layout():
            return pn.evaluate("""() => {
                const r = (el) => {
                    if (!el) return null;
                    const b = el.getBoundingClientRect();
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return null;
                    return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
                };
                const ctas = Array.from(document.querySelectorAll('#hero-scene > div a[data-biyoo-point]'))
                    .filter(el => !el.closest('ul[aria-label="Verified proof"]'))
                    .map(el => ({ text: (el.innerText || '').trim(), rect: r(el) }));
                const stripEls = ['#biyoo-ask-pill', '#biyoo-quiet-toggle', '#biyoo-reset-position', '.biyoo-controls-row']
                    .map(sel => ({ sel, rect: r(document.querySelector(sel)) }))
                    .filter(x => x.rect !== null);
                const panel = document.querySelector('[data-testid="biyoo-qa-panel"]');
                const status = document.querySelector('[data-testid="biyoo-qa-status"]');
                const roleBtns = Array.from(document.querySelectorAll('[data-testid^="biyoo-qa-role-"]'))
                    .filter(el => el.getAttribute('data-testid') !== 'biyoo-qa-role-bar')
                    .map(el => ({ id: el.getAttribute('data-testid'), rect: r(el), sw: el.scrollWidth, cw: el.clientWidth }));
                const qaChips = Array.from(document.querySelectorAll('[data-testid="biyoo-qa-chip"]'))
                    .map(el => ({ text: (el.innerText || '').trim(), rect: r(el), sw: el.scrollWidth, cw: el.clientWidth }));
                return {
                    vw: window.innerWidth,
                    vh: window.innerHeight,
                    docSw: document.documentElement.scrollWidth,
                    tucked: document.querySelector('[data-testid="global-biyoo-container"]')?.getAttribute('data-biyoo-peek-tucked'),
                    h1: r(document.querySelector('#hero-scene h1')),
                    puppet: r(document.querySelector('[data-testid="biyoo-live-puppet"]')),
                    ctas,
                    stripEls,
                    panel: r(panel),
                    status: status ? { text: status.innerText.trim(), sw: status.scrollWidth, cw: status.clientWidth } : null,
                    roleBtns,
                    qaChips,
                };
            }""")

        # At rest: docScrollWidth == vw, no strip elements, Biyoo inside safe margins, no overlap with CTAs
        d_rest = collect_layout()
        assert d_rest["docSw"] == vw, f"{vw}x{vh} rest: docScrollWidth={d_rest['docSw']} != {vw}"
        assert len(d_rest["stripEls"]) == 0, f"{vw}x{vh}: floating strip elements must be removed on mobile: {d_rest['stripEls']}"
        p_box = d_rest["puppet"]
        assert p_box["left"] >= 8 and p_box["top"] >= 8 and p_box["right"] <= vw - 8 and p_box["bottom"] <= vh - 8, (
            f"{vw}x{vh} Biyoo outside safe margins: {p_box}"
        )
        for cta in d_rest["ctas"]:
            assert not rects_overlap(p_box, cta["rect"]), f"{vw}x{vh} Biyoo overlaps CTA {cta}: {p_box}"

        # Double-tap Biyoo to open Q&A panel -> header controls within panel width (>=44px), chips within panel width, status not truncated, panel does not cover h1
        pn.locator('[data-testid="biyoo-silhouette-hitbox"]').dblclick(force=True)
        pn.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=8000)
        pn.wait_for_timeout(320)
        d_open = collect_layout()
        q = d_open["panel"]
        assert d_open["docSw"] == vw, f"{vw}x{vh} panel open: docScrollWidth={d_open['docSw']} != {vw}"
        assert q["left"] >= 0 and q["top"] >= 0 and q["right"] <= vw + 0.5 and q["bottom"] <= vh + 0.5, f"{vw}x{vh} panel clipped: {q}"
        assert not rects_overlap(q, d_open["h1"]), f"{vw}x{vh} panel covers h1: panel={q}, h1={d_open['h1']}"
        assert d_open["status"] and d_open["status"]["sw"] <= d_open["status"]["cw"] + 1, f"{vw}x{vh} status truncated: {d_open['status']}"
        hdr_check = pn.evaluate("""() => {
            const p = document.querySelector('[data-testid="biyoo-qa-panel"]').getBoundingClientRect();
            const hdr = document.querySelector('[data-testid="biyoo-qa-header"]');
            const btns = ['biyoo-qa-quiet-toggle', 'biyoo-qa-reset-position', 'biyoo-qa-close'].map(id => {
                const el = document.querySelector(`[data-testid="${id}"]`);
                const r = el ? el.getBoundingClientRect() : null;
                return { id, aria: el ? el.getAttribute('aria-label') : null, r: r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } : null };
            });
            return { p: { left: p.left, right: p.right }, hdrSw: hdr.scrollWidth, hdrCw: hdr.clientWidth, btns };
        }""")
        assert hdr_check["hdrSw"] <= hdr_check["hdrCw"] + 1, f"{vw}x{vh}: panel header overflow {hdr_check['hdrSw']}/{hdr_check['hdrCw']}"
        for b in hdr_check["btns"]:
            assert b["r"] and b["r"]["width"] >= 44 and b["r"]["height"] >= 44, f"{vw}x{vh}: header button {b['id']} < 44px: {b}"
            assert b["r"]["left"] >= hdr_check["p"]["left"] - 0.5 and b["r"]["right"] <= hdr_check["p"]["right"] + 0.5, (
                f"{vw}x{vh}: header button {b['id']} outside panel {hdr_check['p']}: {b['r']}"
            )
        for rb in d_open["roleBtns"]:
            assert rb["rect"]["left"] >= q["left"] - 0.5 and rb["rect"]["right"] <= q["right"] + 0.5, f"{vw}x{vh} mode chip outside panel: {rb} vs {q}"
            assert rb["sw"] <= rb["cw"] + 1, f"{vw}x{vh} mode chip text clipped: {rb}"
        assert len(d_open["qaChips"]) >= 4
        for ch in d_open["qaChips"]:
            assert ch["rect"]["left"] >= q["left"] - 0.5 and ch["rect"]["right"] <= q["right"] + 0.5, f"{vw}x{vh} panel chip outside panel: {ch} vs {q}"
        snap(pn, f"{vw}x{vh}-panel-open")

        # Conversation at narrow viewport -> still within bounds, status not truncated, docScrollWidth == vw
        pn.locator('[data-testid="biyoo-qa-chip"]').first.tap()
        pn.locator('[data-testid="biyoo-qa-receipt-link"]').first.wait_for(state="visible", timeout=6000)
        pn.wait_for_timeout(150)
        d_conv = collect_layout()
        assert d_conv["docSw"] == vw, f"{vw}x{vh} conversation: docScrollWidth={d_conv['docSw']} != {vw}"
        assert not rects_overlap(d_conv["panel"], d_conv["h1"]), f"{vw}x{vh} conversation panel covers h1"
        assert d_conv["status"]["sw"] <= d_conv["status"]["cw"] + 1, f"{vw}x{vh} status truncated after answer: {d_conv['status']}"
        snap(pn, f"{vw}x{vh}-panel-conversation")
        print(f"[{vw}x{vh}-narrow-touch] docSw={d_conv['docSw']} panel={q['width']:.0f}x{q['height']:.0f} status={d_conv['status']['text']!r} -> OK", flush=True)
        ctx_n.close()

    assert_narrow_mobile(360, 780)
    assert_narrow_mobile(360, 640)
    assert_narrow_mobile(390, 844)
    assert_narrow_mobile(320, 640)

    # ================================================================
    # PART 3: Reduced-Motion (no typing delay; instant full answer)
    # ================================================================
    ctx_rm = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page_rm = ctx_rm.new_page()
    page_rm.on("pageerror", lambda err: errors.append(f"rm:{err}"))
    page_rm.goto(BASE_PROD, wait_until="domcontentloaded")
    page_rm.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    page_rm.wait_for_timeout(600)
    page_rm.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    page_rm.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=8000)
    page_rm.wait_for_timeout(120)

    t0 = time.perf_counter()
    page_rm.locator('[data-testid="biyoo-qa-chip"]').first.click()
    page_rm.locator('[data-testid="biyoo-qa-receipt-link"]').first.wait_for(state="visible", timeout=600)
    elapsed_ms = (time.perf_counter() - t0) * 1000
    rm_ans_len = len(page_rm.locator('[data-testid="biyoo-qa-answer"]').first.inner_text().strip())
    snap(page_rm, "1280-reduced-motion")
    print(f"[6. reduced-motion] instant_ms={elapsed_ms:.1f} answer_len={rm_ans_len}", flush=True)
    assert elapsed_ms < 450 and rm_ans_len > 25

    ctx_rm.close()
    browser.close()

    assert len(errors) == 0, f"Page errors observed: {errors}"
    print("ALL QA REDESIGN VERIFICATIONS PASSED!", flush=True)
