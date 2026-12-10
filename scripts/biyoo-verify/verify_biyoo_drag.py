import json
import os
import sys
import tempfile
import time
import urllib.request
import urllib.error
from playwright.sync_api import sync_playwright

OUT_DIR = os.environ.get("BIYOO_OUT_DIR", os.path.join(tempfile.gettempdir(), "biyoo-verify-screenshots"))
os.makedirs(OUT_DIR, exist_ok=True)

BASE_DEV = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3099"
BASE_PROD = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:3098"


def get_biyoo_info(page):
    for _ in range(3):
        info = page.evaluate("""() => {
            const container = document.querySelector('[data-testid="global-biyoo-container"]');
            const puppet = document.querySelector('[data-testid="biyoo-live-puppet"]');
            const bubble = document.querySelector('[data-testid="biyoo-speech-bubble"]');
            const hitbox = document.querySelector('[data-testid="biyoo-silhouette-hitbox"]');
            const armL = document.querySelector('[data-testid="biyoo-arm-l-group"]');
            const footL = document.querySelector('[data-testid="biyoo-foot-l-group"]');
            const tiltG = document.querySelector('[data-testid="biyoo-carry-tilt-group"]');
            const pRect = puppet ? puppet.getBoundingClientRect() : null;
            const cRect = container ? container.getBoundingClientRect() : null;
            const hitboxStyle = hitbox ? getComputedStyle(hitbox) : null;
            return {
                state: container ? container.getAttribute('data-biyoo-state') : null,
                expression: puppet ? puppet.getAttribute('data-biyoo-expression') : null,
                positioned: container ? container.getAttribute('data-biyoo-positioned') : null,
                bubble: bubble ? bubble.textContent.replace('✕', '').trim() : null,
                bubbleSide: bubble ? bubble.getAttribute('data-bubble-side') : null,
                bubbleVertical: bubble ? bubble.getAttribute('data-bubble-vertical') : null,
                puppetRect: pRect ? { left: pRect.left, top: pRect.top, right: pRect.right, bottom: pRect.bottom, width: pRect.width, height: pRect.height } : null,
                containerRect: cRect ? { left: cRect.left, top: cRect.top, right: cRect.right, bottom: cRect.bottom, width: cRect.width, height: cRect.height } : null,
                dragTiltVar: puppet ? puppet.style.getPropertyValue('--biyoo-drag-tilt') : null,
                armLDangleVar: puppet ? puppet.style.getPropertyValue('--biyoo-arm-l-dangle') : null,
                footLDangleVar: puppet ? puppet.style.getPropertyValue('--biyoo-foot-l-dangle') : null,
                armLTransform: armL ? armL.style.transform : null,
                footLTransform: footL ? footL.style.transform : null,
                tiltTransform: tiltG ? tiltG.style.transform : null,
                touchAction: hitboxStyle ? hitboxStyle.touchAction : null,
            };
        }""")
        if info["expression"] != "blink":
            return info
        page.wait_for_timeout(150)
    return info


def drag_biyoo_mouse(page, dx, dy, steps=12, release=True):
    rect = page.evaluate("""() => {
        const el = document.querySelector('[data-testid="biyoo-live-puppet"]');
        const r = el.getBoundingClientRect();
        return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    }""")
    sx, sy = rect["cx"], rect["cy"]
    page.mouse.move(sx, sy)
    page.mouse.down()
    for i in range(1, steps + 1):
        nx = sx + (dx * i / steps)
        ny = sy + (dy * i / steps)
        page.mouse.move(nx, ny)
        page.wait_for_timeout(18)
    if release:
        page.mouse.up()
    return sx + dx, sy + dy


def snap_screenshot(page, name):
    path = os.path.join(OUT_DIR, f"{name}.png")
    page.screenshot(path=path)
    return path


def run_all():
    print(f"=== BIYOO DRAG + PATIENCE + MOODS VERIFICATION ===")
    print(f"DEV={BASE_DEV}  PROD={BASE_PROD}")

    # 0. Check /biyoo-test HTTP 404 in production
    try:
        req = urllib.request.Request(f"{BASE_PROD}/biyoo-test", method="GET")
        urllib.request.urlopen(req)
        prod_status = 200
    except urllib.error.HTTPError as e:
        prod_status = e.code
    print(f"[PROD] GET /biyoo-test -> HTTP {prod_status}")
    assert prod_status == 404, f"Expected 404 in production, got {prod_status}"

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ------------------------------------------------------------------
        # A. /biyoo-test NEW MOODS VERIFICATION + SCREENSHOTS
        # ------------------------------------------------------------------
        print("\n--- [A] /biyoo-test New Moods ---")
        ctx_test = browser.new_context(viewport={"width": 1280, "height": 900})
        page_test = ctx_test.new_page()
        page_test.goto(f"{BASE_DEV}/biyoo-test", wait_until="domcontentloaded")
        page_test.locator('[data-testid="force-annoyed-btn"]').wait_for(state="visible", timeout=20000)
        page_test.wait_for_timeout(400)

        new_moods = [
            "annoyed",
            "dizzy",
            "smug",
            "embarrassed",
            "worried",
            "suspicious",
            "deadpan",
            "proud",
            "excited",
        ]
        stage = page_test.locator('[data-testid="puppet-stage"]')
        for mood in new_moods:
            btn = page_test.locator(f'[data-testid="force-{mood}-btn"]')
            btn.scroll_into_view_if_needed()
            btn.click()
            page_test.wait_for_timeout(220)
            expr = stage.locator('[data-biyoo-expression]').get_attribute("data-biyoo-expression")
            if expr == "blink":
                page_test.wait_for_timeout(180)
                expr = stage.locator('[data-biyoo-expression]').get_attribute("data-biyoo-expression")
            badge = page_test.locator('[data-testid="active-state-badge"]').inner_text().strip().lower()
            bubble_loc = stage.locator('[data-testid="biyoo-speech-bubble"]')
            b_txt = bubble_loc.inner_text().replace("✕", "").strip() if bubble_loc.count() > 0 else None
            print(f"[biyoo-test] mood={mood} badge={badge} expr={expr} bubble={b_txt!r}")
            assert badge == mood, f"Badge mismatch: {badge} != {mood}"
            assert expr == mood, f"Expr mismatch: {expr} != {mood}"
            stage.screenshot(path=os.path.join(OUT_DIR, f"testbench-{mood}.png"))
        ctx_test.close()

        # ------------------------------------------------------------------
        # B. DESKTOP (1280x800) LIVE TESTS + SCREENSHOTS (on production build)
        # ------------------------------------------------------------------
        print("\n--- [B] Desktop 1280x800 Live Tests ---")
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))

        page.goto(BASE_PROD, wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)

        # 1. Click opens Q&A still works
        hitbox = page.locator('[data-testid="biyoo-silhouette-hitbox"]')
        hitbox.click(force=True)
        page.wait_for_timeout(300)
        qa_visible = page.locator('[data-testid="biyoo-qa-panel"]').is_visible()
        info_click = get_biyoo_info(page)
        print(f"[1. click-opens-QA] qa_visible={qa_visible} state={info_click['state']} expr={info_click['expression']} bubble={info_click['bubble']!r}")
        assert qa_visible, "Q&A modal did not open on click"
        assert info_click["state"] == "happy"
        assert info_click["bubble"] is not None

        # Close Q&A via Escape
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        assert not page.locator('[data-testid="biyoo-qa-panel"]').is_visible(), "Q&A did not close on Escape"

        # Wait for 8s bubble cooldown
        page.wait_for_timeout(8200)

        # 2. Drag moves him + carried state + dangle/tilt + Grab 1 (confused)
        before = get_biyoo_info(page)
        drag_biyoo_mouse(page, -320, -240, steps=16, release=False)
        page.wait_for_timeout(120)
        carried_info = get_biyoo_info(page)
        print(f"[2. carried (Grab 1)] state={carried_info['state']} expr={carried_info['expression']} bubble={carried_info['bubble']!r} tilt={carried_info['dragTiltVar']} armL={carried_info['armLDangleVar']} footL={carried_info['footLDangleVar']}")
        assert carried_info["state"] == "carried"
        assert carried_info["expression"] == "confused"
        assert carried_info["bubble"] is not None
        assert carried_info["tiltTransform"] and "var(--biyoo-drag-tilt" in carried_info["tiltTransform"]
        assert carried_info["armLTransform"] and "var(--biyoo-arm-l-dangle" in carried_info["armLTransform"]
        assert carried_info["footLTransform"] and "var(--biyoo-foot-l-dangle" in carried_info["footLTransform"]
        snap_screenshot(page, "1280-carried")

        # Release -> dropped-dizzy (~1s) -> settle ("Done fooling around?")
        page.mouse.up()
        page.wait_for_timeout(200)
        dizzy_info = get_biyoo_info(page)
        print(f"[2b. dropped-dizzy] state={dizzy_info['state']} expr={dizzy_info['expression']} pos=({dizzy_info['puppetRect']['left']:.1f}, {dizzy_info['puppetRect']['top']:.1f}) before=({before['puppetRect']['left']:.1f}, {before['puppetRect']['top']:.1f})")
        assert dizzy_info["state"] == "dizzy"
        assert dizzy_info["expression"] == "dizzy"
        assert abs(dizzy_info["puppetRect"]["left"] - before["puppetRect"]["left"]) > 150
        snap_screenshot(page, "1280-dropped-dizzy")

        # Wait for dizzy settle (1.1s) + remaining cooldown so settle bubble shows if cooldown passed, or test settle after fresh grab
        page.wait_for_timeout(7500)

        # 3. Position persists after reload
        pre_reload = get_biyoo_info(page)
        page.reload(wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)
        post_reload = get_biyoo_info(page)
        print(f"[3. persist-reload] before=({pre_reload['puppetRect']['left']:.1f}, {pre_reload['puppetRect']['top']:.1f}) after=({post_reload['puppetRect']['left']:.1f}, {post_reload['puppetRect']['top']:.1f}) positioned={post_reload['positioned']}")
        assert post_reload["positioned"] == "true"
        assert abs(post_reload["puppetRect"]["left"] - pre_reload["puppetRect"]["left"]) <= 2
        assert abs(post_reload["puppetRect"]["top"] - pre_reload["puppetRect"]["top"]) <= 2

        # 4. Clamp on resize (1280x800 -> 600x420)
        # First move near bottom-right corner at 1280x800
        page.evaluate("""() => {
            localStorage.setItem('biyoo_position', JSON.stringify({ x: 1120, y: 610 }));
        }""")
        page.reload(wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(500)
        page.set_viewport_size({"width": 600, "height": 420})
        page.wait_for_timeout(400)
        clamped_info = get_biyoo_info(page)
        cr = clamped_info["containerRect"]
        print(f"[4. clamp-on-resize (600x420)] containerRect=({cr['left']:.1f}, {cr['top']:.1f}, {cr['right']:.1f}, {cr['bottom']:.1f})")
        assert cr["left"] >= 10 and cr["top"] >= 10
        assert cr["right"] <= 600 - 10 and cr["bottom"] <= 420 - 10

        # Restore 1280x800 and reset Biyoo position via control button
        page.set_viewport_size({"width": 1280, "height": 800})
        page.wait_for_timeout(300)
        page.locator('[data-testid="biyoo-reset-position"]').click()
        page.wait_for_timeout(300)
        reset_info = get_biyoo_info(page)
        print(f"[4b. reset-position] positioned={reset_info['positioned']}")
        assert reset_info["positioned"] == "false"

        # 5. Patience meter: Grab 1, 2 (annoyed), 3 (deadpan), 5 ("I live here, you know.")
        # Fresh state on clean localStorage
        page.evaluate("() => localStorage.removeItem('biyoo_position')")
        page.reload(wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)

        # Grab 1
        drag_biyoo_mouse(page, -150, -100, steps=8, release=False)
        page.wait_for_timeout(120)
        g1 = get_biyoo_info(page)
        print(f"[5a. grab 1] state={g1['state']} expr={g1['expression']} bubble={g1['bubble']!r}")
        assert g1["state"] == "carried" and g1["expression"] == "confused" and g1["bubble"]
        page.mouse.up()
        page.wait_for_timeout(8200)

        # Grab 2 -> annoyed
        drag_biyoo_mouse(page, -120, -80, steps=8, release=False)
        page.wait_for_timeout(120)
        g2 = get_biyoo_info(page)
        print(f"[5b. grab 2] state={g2['state']} expr={g2['expression']} bubble={g2['bubble']!r}")
        assert g2["state"] == "carried" and g2["expression"] == "annoyed" and g2["bubble"]
        snap_screenshot(page, "1280-annoyed")
        page.mouse.up()
        page.wait_for_timeout(8200)

        # Grab 3 -> deadpan
        drag_biyoo_mouse(page, 100, 60, steps=8, release=False)
        page.wait_for_timeout(120)
        g3 = get_biyoo_info(page)
        print(f"[5c. grab 3] state={g3['state']} expr={g3['expression']} bubble={g3['bubble']!r}")
        assert g3["state"] == "carried" and g3["expression"] == "deadpan" and g3["bubble"]
        snap_screenshot(page, "1280-deadpan")
        page.mouse.up()
        page.wait_for_timeout(1200)
        settle_info = get_biyoo_info(page)
        print(f"[5c-settle] state={settle_info['state']} expr={settle_info['expression']}")

        # Grab 4 (fast)
        drag_biyoo_mouse(page, -60, -40, steps=6, release=True)
        page.wait_for_timeout(7200)

        # Grab 5 -> fed up ("I live here, you know.")
        drag_biyoo_mouse(page, 60, 40, steps=8, release=False)
        page.wait_for_timeout(120)
        g5 = get_biyoo_info(page)
        print(f"[5d. grab 5] state={g5['state']} expr={g5['expression']} bubble={g5['bubble']!r}")
        assert g5["state"] == "carried"
        assert g5["bubble"] == "I live here, you know.", f"Expected 'I live here, you know.', got {g5['bubble']!r}"
        page.mouse.up()

        # 6. Re-grab within 3s of drop -> suspicious (fresh page, hold grab 1 for 8.2s, drop, regrab in 0.4s)
        page.evaluate("() => localStorage.removeItem('biyoo_position')")
        page.reload(wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)
        drag_biyoo_mouse(page, -140, -100, steps=8, release=False)
        page.wait_for_timeout(8300)
        page.mouse.up()
        page.wait_for_timeout(400)
        drag_biyoo_mouse(page, -80, -40, steps=6, release=False)
        page.wait_for_timeout(120)
        susp = get_biyoo_info(page)
        print(f"[6. re-grab <3s] state={susp['state']} expr={susp['expression']} bubble={susp['bubble']!r}")
        assert susp["state"] == "carried" and susp["expression"] == "suspicious" and susp["bubble"]
        snap_screenshot(page, "1280-suspicious")
        page.mouse.up()

        # 7. Drop on project card/section -> smug (scroll to #scenario-select or #edge-cloud, wait 8.2s, drop on card)
        page.evaluate("() => localStorage.removeItem('biyoo_position')")
        page.reload(wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)
        page.locator("#scenario-select").scroll_into_view_if_needed()
        page.wait_for_timeout(8500)
        # Compute delta from Biyoo center to [data-world="raft"] card center
        delta = page.evaluate("""() => {
            const p = document.querySelector('[data-testid="biyoo-live-puppet"]').getBoundingClientRect();
            const card = document.querySelector('#scenario-select [data-world="raft"]');
            const c = card.getBoundingClientRect();
            return {
                dx: (c.left + c.width / 2) - (p.left + p.width / 2),
                dy: (c.top + c.height / 2) - (p.top + p.height / 2),
            };
        }""")
        drag_biyoo_mouse(page, delta["dx"], delta["dy"], steps=12, release=False)
        page.wait_for_timeout(8300)  # allow cooldown from grab 1 bubble so drop bubble displays
        page.mouse.up()
        page.wait_for_timeout(200)
        smug_info = get_biyoo_info(page)
        print(f"[7. drop-on-project] state={smug_info['state']} expr={smug_info['expression']} bubble={smug_info['bubble']!r}")
        assert smug_info["state"] == "smug" and smug_info["expression"] == "smug"
        assert smug_info["bubble"] and ("Raft" in smug_info["bubble"] or "consensus" in smug_info["bubble"] or "linearizability" in smug_info["bubble"])
        snap_screenshot(page, "1280-smug")

        # 8. Edge drop -> embarrassed + snap back to safe margin
        print("[8] starting edge-drop...", flush=True)
        page.evaluate("() => { localStorage.removeItem('biyoo_position'); window.scrollTo(0, 0); }")
        page.goto(BASE_PROD, wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)
        cur_p = get_biyoo_info(page)["puppetRect"]
        drag_biyoo_mouse(page, -(cur_p["left"] + 40), 0, steps=10, release=False)
        page.wait_for_timeout(8300)
        page.mouse.up()
        page.wait_for_timeout(200)
        emb_info = get_biyoo_info(page)
        print(f"[8. edge-drop] state={emb_info['state']} expr={emb_info['expression']} bubble={emb_info['bubble']!r} left={emb_info['containerRect']['left']:.1f} bubbleSide={emb_info['bubbleSide']}")
        assert emb_info["state"] == "embarrassed" and emb_info["expression"] == "embarrassed"
        assert emb_info["bubble"] is not None
        assert emb_info["containerRect"]["left"] >= 10
        assert emb_info["bubbleSide"] == "left"
        snap_screenshot(page, "1280-embarrassed")

        # 9. Drop on hero name -> worried
        print("[9] starting hero-name-drop...", flush=True)
        page.evaluate("() => { localStorage.removeItem('biyoo_position'); window.scrollTo(0, 0); }")
        page.goto(BASE_PROD, wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(8500)
        delta_hero = page.evaluate("""() => {
            const p = document.querySelector('[data-testid="biyoo-live-puppet"]').getBoundingClientRect();
            const h = document.querySelector('#hero-scene h1.hero-name-glow');
            const hr = h.getBoundingClientRect();
            return {
                dx: (hr.left + hr.width / 2) - (p.left + p.width / 2),
                dy: (hr.top + hr.height / 2) - (p.top + p.height / 2),
            };
        }""")
        drag_biyoo_mouse(page, delta_hero["dx"], delta_hero["dy"], steps=12, release=False)
        page.wait_for_timeout(8300)
        page.mouse.up()
        page.wait_for_timeout(200)
        worried_info = get_biyoo_info(page)
        print(f"[9. hero-name-drop] state={worried_info['state']} expr={worried_info['expression']} bubble={worried_info['bubble']!r}")
        assert worried_info["state"] == "worried" and worried_info["expression"] == "worried"
        assert worried_info["bubble"] is not None

        # 10. Normal drop dizzy -> ~1s settle "Done fooling around?"
        print("[10] starting dizzy->settle...", flush=True)
        page.evaluate("() => localStorage.removeItem('biyoo_position')")
        page.goto(BASE_PROD, wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)
        drag_biyoo_mouse(page, -180, -140, steps=10, release=False)
        page.wait_for_timeout(8300)
        page.mouse.up()
        page.wait_for_timeout(150)
        d1 = get_biyoo_info(page)
        page.wait_for_timeout(1100)
        d2 = get_biyoo_info(page)
        print(f"[10. dizzy->settle] t=150ms state={d1['state']}/{d1['expression']}, t=1250ms state={d2['state']}/{d2['expression']} bubble={d2['bubble']!r}")
        assert d1["state"] == "dizzy" and d1["expression"] == "dizzy"
        assert d2["state"] == "annoyed" and d2["expression"] == "annoyed"
        assert d2["bubble"] == "Done fooling around?"

        # 11. Keyboard: focus ring visible + Shift+Arrow moves 24px + Escape cancels drag
        page.evaluate("() => localStorage.removeItem('biyoo_position')")
        page.goto(BASE_PROD, wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page.wait_for_timeout(600)
        # Focus via Tab until hitbox is focused or focus directly after keyboard event
        page.locator('[data-testid="biyoo-silhouette-hitbox"]').focus()
        page.wait_for_timeout(100)
        kb_before = get_biyoo_info(page)["containerRect"]
        page.keyboard.press("Shift+ArrowLeft")
        page.wait_for_timeout(100)
        page.keyboard.press("Shift+ArrowUp")
        page.wait_for_timeout(150)
        kb_after = get_biyoo_info(page)["containerRect"]
        focus_outline = page.evaluate("""() => {
            const el = document.querySelector('[data-testid="biyoo-silhouette-hitbox"]');
            const s = getComputedStyle(el);
            return { active: document.activeElement === el, outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth };
        }""")
        print(f"[11a. keyboard-move] before=({kb_before['left']:.1f}, {kb_before['top']:.1f}) after=({kb_after['left']:.1f}, {kb_after['top']:.1f}) focus={focus_outline}")
        assert abs((kb_before["left"] - kb_after["left"]) - 24) <= 2
        assert abs((kb_before["top"] - kb_after["top"]) - 24) <= 2
        assert focus_outline["active"] is True

        # Escape cancels drag
        esc_before = get_biyoo_info(page)["containerRect"]
        drag_biyoo_mouse(page, -200, -150, steps=8, release=False)
        page.wait_for_timeout(100)
        assert get_biyoo_info(page)["state"] == "carried"
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        page.mouse.up()
        page.wait_for_timeout(150)
        esc_after = get_biyoo_info(page)
        print(f"[11b. escape-cancel-drag] state={esc_after['state']} left_diff={abs(esc_after['containerRect']['left'] - esc_before['left']):.1f}")
        assert esc_after["state"] != "carried"
        assert abs(esc_after["containerRect"]["left"] - esc_before["left"]) <= 2

        ctx.close()

        # ------------------------------------------------------------------
        # C. REDUCED MOTION (no dangle/tilt, expressions still change)
        # ------------------------------------------------------------------
        print("\n--- [C] Reduced Motion ---")
        ctx_rm = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        page_rm = ctx_rm.new_page()
        page_rm.goto(BASE_PROD, wait_until="domcontentloaded")
        page_rm.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page_rm.wait_for_timeout(600)
        drag_biyoo_mouse(page_rm, -320, -240, steps=10, release=False)
        page_rm.wait_for_timeout(150)
        rm_carried = get_biyoo_info(page_rm)
        print(f"[12. reduced-motion carried] state={rm_carried['state']} expr={rm_carried['expression']} bubble={rm_carried['bubble']!r} tilt={rm_carried['tiltTransform']} armL={rm_carried['armLTransform']} footL={rm_carried['footLTransform']}")
        assert rm_carried["state"] == "carried"
        assert rm_carried["expression"] == "confused"
        assert rm_carried["bubble"] is not None
        assert not rm_carried["tiltTransform"], f"Expected no tilt in reduced motion, got {rm_carried['tiltTransform']}"
        assert not rm_carried["armLTransform"], f"Expected no arm dangle in reduced motion, got {rm_carried['armLTransform']}"
        assert not rm_carried["footLTransform"], f"Expected no foot dangle in reduced motion, got {rm_carried['footLTransform']}"
        page_rm.mouse.up()
        page_rm.wait_for_timeout(150)
        rm_dizzy = get_biyoo_info(page_rm)
        print(f"[12b. reduced-motion drop] state={rm_dizzy['state']} expr={rm_dizzy['expression']}")
        assert rm_dizzy["state"] == "dizzy" and rm_dizzy["expression"] == "dizzy"
        ctx_rm.close()

        # ------------------------------------------------------------------
        # D. MOBILE 375x812 TOUCH DRAG + SWIPE SCROLL + SCREENSHOTS
        # ------------------------------------------------------------------
        print("\n--- [D] Mobile 375x812 Touch & Screenshots ---")
        ctx_mob = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
        page_mob = ctx_mob.new_page()
        cdp = ctx_mob.new_cdp_session(page_mob)
        page_mob.goto(BASE_PROD, wait_until="domcontentloaded")
        page_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page_mob.wait_for_timeout(700)

        # Verify touch-action on Biyoo vs page
        mob_init = get_biyoo_info(page_mob)
        print(f"[13a. mobile touch-action] hitbox={mob_init['touchAction']}")
        assert mob_init["touchAction"] == "none"

        # Touch drag on Biyoo via CDP Input.dispatchTouchEvent -> must NOT scroll page, MUST move Biyoo
        scroll_before = page_mob.evaluate("() => window.scrollY")
        px = mob_init["puppetRect"]["left"] + mob_init["puppetRect"]["width"] / 2
        py = mob_init["puppetRect"]["top"] + mob_init["puppetRect"]["height"] / 2

        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": px, "y": py, "id": 1}]})
        for i in range(1, 13):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": px - 18 * i, "y": py - 35 * i, "id": 1}]})
            page_mob.wait_for_timeout(20)

        mob_carried = get_biyoo_info(page_mob)
        scroll_during = page_mob.evaluate("() => window.scrollY")
        snap_screenshot(page_mob, "375-carried")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page_mob.wait_for_timeout(150)
        mob_dizzy = get_biyoo_info(page_mob)
        snap_screenshot(page_mob, "375-dropped-dizzy")
        print(f"[13b. mobile touch-drag] scroll_before={scroll_before} scroll_during={scroll_during} carried_state={mob_carried['state']} drop_state={mob_dizzy['state']} moved_dx={mob_init['puppetRect']['left'] - mob_dizzy['puppetRect']['left']:.1f} bubble={mob_carried['bubble']!r}")
        assert scroll_during == scroll_before, f"Page scrolled during Biyoo touch drag: {scroll_before} -> {scroll_during}"
        assert mob_carried["state"] == "carried"
        assert mob_carried["bubble"] is None, f"Expected mobile drag-chatter bubble suppressed, got {mob_carried['bubble']!r}"
        assert mob_dizzy["state"] == "dizzy"
        assert abs(mob_init["puppetRect"]["left"] - mob_dizzy["puppetRect"]["left"]) > 80

        # Verify Q&A anchor follows Biyoo & flips left when Biyoo is on left side at 375px
        page_mob.locator('[data-testid="biyoo-silhouette-hitbox"]').dblclick(force=True)
        page_mob.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=10000)
        page_mob.wait_for_timeout(150)
        qa_rect = page_mob.evaluate("() => document.querySelector('[data-testid=\"biyoo-qa-panel\"]').getBoundingClientRect()")
        p_rect_mob = get_biyoo_info(page_mob)["puppetRect"]
        print(f"[13b-qa-flip] puppet=({p_rect_mob['left']:.1f},{p_rect_mob['top']:.1f}) qa=({qa_rect['left']:.1f},{qa_rect['top']:.1f})")
        assert qa_rect["left"] < 80
        page_mob.keyboard.press("Escape")
        page_mob.wait_for_timeout(200)

        # Page touch swipe elsewhere MUST still scroll the page!
        swipe_x, swipe_y = 120, 420
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": swipe_x, "y": swipe_y, "id": 2}]})
        for i in range(1, 10):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": swipe_x, "y": swipe_y - 28 * i, "id": 2}]})
            page_mob.wait_for_timeout(16)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page_mob.wait_for_timeout(300)
        scroll_after_swipe = page_mob.evaluate("() => window.scrollY")
        print(f"[13c. mobile swipe-elsewhere] scroll_before={scroll_before} scroll_after_swipe={scroll_after_swipe}")
        assert scroll_after_swipe > scroll_before + 50, f"Expected page swipe to scroll, got {scroll_after_swipe}"

        # Capture remaining 375px mood screenshots (annoyed, deadpan, smug, embarrassed, suspicious)
        page_mob.evaluate("() => { localStorage.removeItem('biyoo_position'); window.scrollTo(0, 0); }")
        page_mob.reload(wait_until="domcontentloaded")
        page_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page_mob.wait_for_timeout(600)

        # Grab 1 -> wait 8.2s -> Grab 2 (annoyed)
        drag_biyoo_mouse(page_mob, -60, -80, steps=6, release=True)
        page_mob.wait_for_timeout(8200)
        drag_biyoo_mouse(page_mob, -60, -80, steps=6, release=False)
        page_mob.wait_for_timeout(120)
        snap_screenshot(page_mob, "375-annoyed")
        page_mob.mouse.up()
        page_mob.wait_for_timeout(8200)

        # Grab 3 (deadpan)
        drag_biyoo_mouse(page_mob, 40, 40, steps=6, release=False)
        page_mob.wait_for_timeout(120)
        snap_screenshot(page_mob, "375-deadpan")
        page_mob.mouse.up()

        # Re-grab suspicious at 375
        page_mob.evaluate("() => localStorage.removeItem('biyoo_position')")
        page_mob.reload(wait_until="domcontentloaded")
        page_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page_mob.wait_for_timeout(600)
        drag_biyoo_mouse(page_mob, -60, -60, steps=6, release=False)
        page_mob.wait_for_timeout(8200)
        page_mob.mouse.up()
        page_mob.wait_for_timeout(350)
        drag_biyoo_mouse(page_mob, -30, -30, steps=6, release=False)
        page_mob.wait_for_timeout(120)
        assert get_biyoo_info(page_mob)["expression"] == "suspicious"
        snap_screenshot(page_mob, "375-suspicious")
        page_mob.mouse.up()

        # Smug at 375 (drop on project card)
        page_mob.evaluate("() => localStorage.removeItem('biyoo_position')")
        page_mob.goto(BASE_PROD, wait_until="domcontentloaded")
        page_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=20000)
        page_mob.wait_for_timeout(600)
        page_mob.locator("#scenario-select").scroll_into_view_if_needed()
        page_mob.wait_for_timeout(8300)
        delta_m = page_mob.evaluate("""() => {
            const p = document.querySelector('[data-testid="biyoo-live-puppet"]').getBoundingClientRect();
            const card = document.querySelector('#scenario-select [data-world="raft"]');
            const c = card.getBoundingClientRect();
            return {
                dx: (c.left + c.width / 2) - (p.left + p.width / 2),
                dy: (c.top + c.height / 2) - (p.top + p.height / 2),
            };
        }""")
        drag_biyoo_mouse(page_mob, delta_m["dx"], delta_m["dy"], steps=8, release=False)
        page_mob.wait_for_timeout(8200)
        page_mob.mouse.up()
        page_mob.wait_for_timeout(200)
        assert get_biyoo_info(page_mob)["state"] == "smug"
        snap_screenshot(page_mob, "375-smug")

        # Embarrassed at 375 (edge drop)
        page_mob.wait_for_timeout(8200)
        cur_pm = get_biyoo_info(page_mob)["puppetRect"]
        drag_biyoo_mouse(page_mob, -(cur_pm["left"] + 30), 0, steps=8, release=False)
        page_mob.wait_for_timeout(8200)
        page_mob.mouse.up()
        page_mob.wait_for_timeout(200)
        assert get_biyoo_info(page_mob)["state"] == "embarrassed"
        snap_screenshot(page_mob, "375-embarrassed")

        ctx_mob.close()
        browser.close()

        assert len(errors) == 0, f"Page errors detected: {errors}"
        print("\nALL PLAYWRIGHT ASSERTIONS PASSED (0 page errors).")
        print(f"Screenshots saved in: {OUT_DIR}")


if __name__ == "__main__":
    run_all()
