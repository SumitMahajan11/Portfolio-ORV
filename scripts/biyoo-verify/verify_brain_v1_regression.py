import os
import sys
from playwright.sync_api import sync_playwright

BASE_DEV = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("BIYOO_DEV_URL", "http://localhost:3099")
BASE_PROD = sys.argv[2] if len(sys.argv) > 2 else os.environ.get("BIYOO_PROD_URL", "http://localhost:3098")


def advance(page, ms: int):
    if ms > 600:
        page.clock.fast_forward(ms - 300)
        page.clock.run_for(300)
    else:
        page.clock.run_for(ms)


def get_state_and_bubble(page):
    c = page.locator('[data-testid="global-biyoo-container"]')
    state = c.get_attribute("data-biyoo-state")
    b = page.locator('[data-testid="biyoo-speech-bubble"]')
    bubble = b.inner_text().replace("\n✕", "").replace("✕", "").strip() if b.count() > 0 else None
    return state, bubble


with sync_playwright() as p:
    b = p.chromium.launch()

    # 1. Eye-follow + Cursor still + Section enter on PROD (real clock)
    ctx = b.new_context(viewport={"width": 1280, "height": 800})
    pg = ctx.new_page()
    pg.goto(BASE_PROD, wait_until="domcontentloaded")
    pg.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    pg.wait_for_timeout(500)

    # Eye-follow
    pg.mouse.move(200, 200)
    pg.wait_for_timeout(250)
    eye_x = pg.evaluate("() => document.querySelector('[data-testid=\"biyoo-live-puppet\"]').style.getPropertyValue('--biyoo-eye-x')")
    eye_y = pg.evaluate("() => document.querySelector('[data-testid=\"biyoo-live-puppet\"]').style.getPropertyValue('--biyoo-eye-y')")
    print(f"[eye-follow] eye_x={eye_x} eye_y={eye_y}", flush=True)
    assert eye_x and eye_y and float(eye_x.replace("px", "")) < 0

    # Cursor still (>2.5s over [data-biyoo-point])
    cta = pg.locator('header a[data-biyoo-point]').first
    box = cta.bounding_box()
    pg.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    pg.wait_for_timeout(2800)
    arm_l = pg.locator('[data-testid="biyoo-arm-l-group"]').evaluate("el => el.style.transform")
    st_cs, _ = get_state_and_bubble(pg)
    print(f"[cursor-still] state={st_cs} armL={arm_l}", flush=True)
    assert st_cs == "curious" and "rotate(68deg)" in arm_l

    # Section enter (#edge-cloud, #ratify) using slow wheel scroll until target is dominant section
    def scroll_until_dominant(target_id: str, max_steps: int = 60):
        for _ in range(max_steps):
            dom = pg.evaluate("""() => {
                const ids = ['hero-scene', 'scenario-select', 'edge-cloud', 'ratify', 'iac-verifier', 'readers-record', 'contact'];
                const vh = Math.max(1, window.innerHeight);
                let bestId = null;
                let bestCov = 0;
                for (const id of ids) {
                    const el = document.getElementById(id);
                    if (!el) continue;
                    const r = el.getBoundingClientRect();
                    if (r.height <= 0 || r.width <= 0) continue;
                    const cov = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top)) / vh;
                    if (cov > bestCov) { bestCov = cov; bestId = id; }
                }
                return { bestId, bestCov };
            }""")
            if dom["bestId"] == target_id and dom["bestCov"] >= 0.5:
                break
            pg.mouse.wheel(0, 240)
            pg.wait_for_timeout(120)

    scroll_until_dominant("edge-cloud")
    pg.wait_for_timeout(300)
    st_ec, _ = get_state_and_bubble(pg)
    print(f"[section #edge-cloud] state={st_ec}", flush=True)
    assert st_ec == "happy"

    scroll_until_dominant("ratify")
    pg.wait_for_timeout(300)
    st_rat, _ = get_state_and_bubble(pg)
    print(f"[section #ratify] state={st_rat}", flush=True)
    assert st_rat == "thinking"
    ctx.close()

    # 2. Fast-scroll, Linger, Scroll-to-Bottom, Return-to-Top (clock-controlled on PROD)
    ctx_s = b.new_context(viewport={"width": 1280, "height": 800})
    pg_s = ctx_s.new_page()
    pg_s.clock.install(time="2026-12-06T14:00:00")
    pg_s.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_s.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    advance(pg_s, 1200)
    for sec_id in ["edge-cloud", "ratify", "iac-verifier", "readers-record", "contact"]:
        for _ in range(30):
            if pg_s.locator(f"#{sec_id}").count() > 0:
                break
            pg_s.clock.run_for(150)

    # 2a. Fast-scroll (>3000px/s sustained >=400ms)
    advance(pg_s, 8500)
    for _ in range(14):
        pg_s.evaluate("window.scrollBy(0, 220)")
        pg_s.clock.run_for(40)
    fs_state, fs_bubble = get_state_and_bubble(pg_s)
    print(f"[fast-scroll] state={fs_state} bubble={fs_bubble!r}", flush=True)
    assert fs_state == "thinking" and fs_bubble in (
        "Whoa — slow down, the story isn't running away!",
        "Scrolling past whole chapters at light speed?!",
        "Careful, reader — you'll blur the footnotes!",
    )

    # 2b. Linger (>50% [data-biyoo-linger] in view for 10s without scroll)
    pg_s.evaluate("document.getElementById('ratify')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    pg_s.clock.run_for(300)
    advance(pg_s, 10500)
    lg_state, lg_bubble = get_state_and_bubble(pg_s)
    print(f"[linger] state={lg_state} bubble={lg_bubble!r}", flush=True)
    assert lg_state == "curious" and lg_bubble in (
        "Reading this part closely, huh?",
        "Something in this section caught your eye...",
        "Taking your time with the proof — I like that.",
    )

    # 2c. Scroll-to-bottom (4th unprompted after hero-prompt + fast-scroll + linger -> capped at 3, state still updates)
    advance(pg_s, 8500)
    pg_s.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    pg_s.clock.run_for(300)
    sb_state, sb_bubble = get_state_and_bubble(pg_s)
    cap_s = pg_s.locator('[data-testid="global-biyoo-container"]').get_attribute("data-biyoo-unprompted-count")
    print(f"[scroll-to-bottom capped] state={sb_state} bubble={sb_bubble!r} cap={cap_s}", flush=True)
    assert sb_state == "surprised" and sb_bubble is None and cap_s == "3"

    # 2d. Return-to-top (5th unprompted before Biyoo interaction -> still capped at 3, state still updates)
    advance(pg_s, 8500)
    pg_s.evaluate("window.scrollTo(0, 0)")
    pg_s.clock.run_for(300)
    rt_state, rt_bubble = get_state_and_bubble(pg_s)
    cap_s = pg_s.locator('[data-testid="global-biyoo-container"]').get_attribute("data-biyoo-unprompted-count")
    print(f"[return-to-top capped] state={rt_state} bubble={rt_bubble!r} cap={cap_s}", flush=True)
    assert rt_state == "happy" and rt_bubble is None and cap_s == "3"

    # Interact with Biyoo -> cap lifts -> return-to-top shows bubble
    pg_s.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    pg_s.clock.run_for(200)
    pg_s.keyboard.press("Escape")
    pg_s.clock.run_for(200)
    advance(pg_s, 8500)
    pg_s.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    pg_s.clock.run_for(300)
    advance(pg_s, 8500)
    pg_s.evaluate("window.scrollTo(0, 0)")
    pg_s.clock.run_for(300)
    rt2_state, rt2_bubble = get_state_and_bubble(pg_s)
    print(f"[return-to-top after interaction] state={rt2_state} bubble={rt2_bubble!r}", flush=True)
    assert rt2_state == "happy" and rt2_bubble in (
        "Back to chapter one! Ready for another pass?",
        "Returned to the prologue. Good to see you again.",
        "Top of the scroll — pick a different scenario?",
    )
    ctx_s.close()

    # 3. Dropped-Q&A flow after a drag (drag -> drop -> settle -> click -> Q&A open & answer)
    ctx_dq = b.new_context(viewport={"width": 1280, "height": 800})
    pg_dq = ctx_dq.new_page()
    pg_dq.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_dq.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    pg_dq.wait_for_timeout(600)

    rect = pg_dq.evaluate("""() => {
        const r = document.querySelector('[data-testid="biyoo-live-puppet"]').getBoundingClientRect();
        return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    }""")
    pg_dq.mouse.move(rect["cx"], rect["cy"])
    pg_dq.mouse.down()
    for i in range(1, 13):
        pg_dq.mouse.move(rect["cx"] - 650 * i / 12, rect["cy"] - 220 * i / 12)
        pg_dq.wait_for_timeout(16)
    pg_dq.mouse.up()
    pg_dq.wait_for_timeout(1300)  # wait past ~1s dizzy settle
    settled_state, _ = get_state_and_bubble(pg_dq)

    # Wait remaining 8s cooldown so click bubble shows too, then click dropped Biyoo to open Q&A
    pg_dq.wait_for_timeout(7200)
    pg_dq.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    pg_dq.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=10000)
    pg_dq.wait_for_timeout(200)

    p_rect = pg_dq.evaluate("() => document.querySelector('[data-testid=\"biyoo-live-puppet\"]').getBoundingClientRect()")
    qa_rect = pg_dq.evaluate("() => document.querySelector('[data-testid=\"biyoo-qa-panel\"]').getBoundingClientRect()")
    pg_dq.locator('[data-testid="biyoo-qa-input"]').fill("What is Ratify?")
    pg_dq.locator('[data-testid="biyoo-qa-input"]').press("Enter")
    pg_dq.locator('[data-testid="biyoo-qa-answer"]').wait_for(state="visible", timeout=5000)
    pg_dq.locator('[data-testid="biyoo-qa-receipt-link"]').first.wait_for(state="visible", timeout=5000)
    ans_text = pg_dq.locator('[data-testid="biyoo-qa-answer"]').inner_text().strip()
    post_qa_state, post_qa_bubble = get_state_and_bubble(pg_dq)
    print(f"[dropped-QA] settled={settled_state} puppet_left={p_rect['left']:.1f} qa_left={qa_rect['left']:.1f} qa_state={post_qa_state} click_bubble={post_qa_bubble!r} answer_len={len(ans_text)}", flush=True)
    assert qa_rect["left"] < 700 and abs(qa_rect["left"] - p_rect["left"]) < 80
    assert len(ans_text) > 20 and post_qa_state in ("happy", "smug")
    pg_dq.keyboard.press("Escape")
    pg_dq.wait_for_timeout(200)
    assert pg_dq.locator('[data-testid="biyoo-qa-panel"]').count() == 0
    ctx_dq.close()

    # 4. Late-night greeting (biyoo_fake_hour = 2)
    ctx_ln = b.new_context(viewport={"width": 1280, "height": 800})
    pg_ln = ctx_ln.new_page()
    pg_ln.add_init_script("sessionStorage.setItem('biyoo_fake_hour', '2');")
    pg_ln.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_ln.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    pg_ln.wait_for_timeout(700)
    st_ln, bub_ln = get_state_and_bubble(pg_ln)
    print(f"[late-night] state={st_ln} bubble={bub_ln!r}", flush=True)
    assert st_ln == "sleepy" and bub_ln
    ctx_ln.close()

    # 5. Return visitor (biyoo_visit_count = 2, daytime clock so late-night does not override after midnight)
    ctx_rv = b.new_context(viewport={"width": 1280, "height": 800})
    pg_rv = ctx_rv.new_page()
    pg_rv.add_init_script("localStorage.setItem('biyoo_visit_count', '2'); sessionStorage.setItem('biyoo_fake_hour', '14');")
    pg_rv.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_rv.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    pg_rv.wait_for_timeout(700)
    st_rv, bub_rv = get_state_and_bubble(pg_rv)
    print(f"[return-visitor] state={st_rv} bubble={bub_rv!r}", flush=True)
    assert st_rv == "happy" and bub_rv
    ctx_rv.close()

    # 6. Idle ladder + Wake + Tab away/return on /biyoo-test?idleScale=0.05
    ctx_tb = b.new_context(viewport={"width": 1280, "height": 800})
    pg_tb = ctx_tb.new_page()
    pg_tb.goto(f"{BASE_DEV}/biyoo-test?idleScale=0.05", wait_until="domcontentloaded")
    pg_tb.locator('[data-testid="sim-tab-away-btn"]').wait_for(state="visible", timeout=15000)
    pg_tb.wait_for_timeout(1400)
    e1 = pg_tb.locator('[data-testid="active-state-badge"]').inner_text().strip().lower()
    pg_tb.wait_for_timeout(1300)
    e2 = pg_tb.locator('[data-testid="active-state-badge"]').inner_text().strip().lower()
    pg_tb.wait_for_timeout(2400)
    e3 = pg_tb.locator('[data-testid="active-state-badge"]').inner_text().strip().lower()
    print(f"[idle-ladder] 1.4s={e1} 2.7s={e2} 5.1s={e3}", flush=True)
    assert e1 == "curious" and e2 == "sleepy" and e3 == "sleeping"

    pg_tb.mouse.click(50, 50)
    pg_tb.wait_for_timeout(250)
    e_wake = pg_tb.locator('[data-testid="active-state-badge"]').inner_text().strip().lower()
    print(f"[wake] state={e_wake}", flush=True)
    assert e_wake == "surprised"

    pg_tb.locator('[data-testid="sim-tab-away-btn"]').click()
    pg_tb.wait_for_timeout(200)
    t_away = pg_tb.title()
    pg_tb.locator('[data-testid="sim-tab-return-btn"]').click()
    pg_tb.wait_for_timeout(200)
    e_ret = pg_tb.locator('[data-testid="active-state-badge"]').inner_text().strip().lower()
    print(f"[tab-away/return] away_title={t_away!r} return_expr={e_ret}", flush=True)
    assert t_away == "Biyoo misses you" and e_ret == "happy"
    ctx_tb.close()

    b.close()
    print("BRAIN V1 REGRESSION SANITY PASSED.")
