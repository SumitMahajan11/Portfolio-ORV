import os
import sys
from playwright.sync_api import sync_playwright

BASE_PROD = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3098"
SHOT_DIR = (
    sys.argv[2]
    if len(sys.argv) > 2
    else os.path.join(
        os.environ.get("TEMP", "."),
        "biyoo_onboarding_memory_shots",
    )
)
os.makedirs(SHOT_DIR, exist_ok=True)


def snap(page, name: str):
    path = os.path.join(SHOT_DIR, f"{name}.png")
    page.screenshot(path=path)
    print(f"SCREENSHOT:{path}", flush=True)


def advance(page, ms: int):
    if ms > 600:
        page.clock.fast_forward(ms - 300)
        page.clock.run_for(300)
    else:
        page.clock.run_for(ms)


def get_biyoo_meta(page):
    return page.evaluate(
        """() => {
        const c = document.querySelector('[data-testid="global-biyoo-container"]');
        const p = document.querySelector('[data-testid="biyoo-live-puppet"]');
        const b = document.querySelector('[data-testid="biyoo-speech-bubble"]');
        const armL = document.querySelector('[data-testid="biyoo-arm-l-group"]');
        const cRect = c ? c.getBoundingClientRect() : null;
        return {
          state: p?.getAttribute('data-biyoo-state'),
          expr: p?.getAttribute('data-biyoo-expression'),
          role: c?.getAttribute('data-biyoo-role'),
          tourActive: c?.getAttribute('data-biyoo-tour-active'),
          tourStep: c?.getAttribute('data-biyoo-tour-step'),
          memoryCount: Number(c?.getAttribute('data-biyoo-memory-count') || '0'),
          bubble: b ? b.innerText.trim() : null,
          armLTransform: armL ? armL.style.transform : '',
          left: cRect ? cRect.left : null,
          top: cRect ? cRect.top : null,
          right: cRect ? cRect.right : null,
          bottom: cRect ? cRect.bottom : null,
          scrollY: window.scrollY,
        };
    }"""
    )


def wait_for_worlds(page, use_clock=False):
    for sec_id in ["edge-cloud", "ratify", "iac-verifier", "contact"]:
        for _ in range(40):
            if page.locator(f"#{sec_id}").count() > 0:
                break
            if use_clock:
                page.clock.run_for(150)
            else:
                page.wait_for_timeout(150)


with sync_playwright() as p:
    browser = p.chromium.launch()
    errors = []

    # ================================================================
    # 1. FIRST VISIT ~6s HERO PROMPT + SKIP + PANEL SWITCH + ENGINEER + PROUD
    # ================================================================
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"d1:{e}"))
    page.clock.install(time="2026-12-06T14:00:00")
    page.goto(BASE_PROD, wait_until="domcontentloaded")
    page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(page, use_clock=True)

    # Not yet at 2s
    advance(page, 2000)
    assert page.locator('[data-testid="biyoo-role-recruiter"]').count() == 0

    # Appears after ~6s idle on hero
    advance(page, 4600)
    page.locator('[data-testid="biyoo-role-recruiter"]').wait_for(state="visible", timeout=5000)
    m_prompt = get_biyoo_meta(page)
    print(f"[1a. 1280 hero 6s prompt] expr={m_prompt['expr']} bubble={m_prompt['bubble']!r}", flush=True)
    assert "Who's visiting?" in (m_prompt["bubble"] or "")
    assert page.locator('[data-testid="biyoo-role-engineer"]').is_visible()
    assert page.locator('[data-testid="biyoo-role-just-looking"]').is_visible()
    assert page.locator('[data-testid="biyoo-intent-skip"]').is_visible()
    snap(page, "1280-intent-prompt")

    # Skip persists in localStorage
    page.locator('[data-testid="biyoo-intent-skip"]').click()
    page.clock.run_for(200)
    dismissed_flag = page.evaluate("() => localStorage.getItem('biyoo_intent_dismissed')")
    assert dismissed_flag == "true" and page.locator('[data-testid="biyoo-speech-bubble"]').count() == 0

    # Open panel -> Role switcher visible -> pick Engineer -> proof links offered -> click proof -> proud
    page.clock.run_for(8200)
    page.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    page.locator('[data-testid="biyoo-qa-role-bar"]').wait_for(state="visible", timeout=5000)
    page.locator('[data-testid="biyoo-qa-role-engineer"]').click()
    page.clock.run_for(200)
    page.locator('[data-testid="biyoo-eng-z3-proof"]').wait_for(state="visible", timeout=5000)
    saved_role = page.evaluate("() => localStorage.getItem('biyoo_visitor_role')")
    m_eng = get_biyoo_meta(page)
    print(f"[1b. engineer from panel] role={saved_role} expr={m_eng['expr']} links_visible=True", flush=True)
    assert saved_role == "engineer"
    assert page.locator('[data-testid="biyoo-eng-ratify-repo"]').is_visible()
    assert page.locator('[data-testid="biyoo-eng-benchmark"]').is_visible()
    assert page.locator('[data-testid="biyoo-eng-ratify-proof"]').is_visible()
    snap(page, "1280-engineer-links")

    # Wait cooldown so proud bubble also shows cleanly, then click internal TLA+/Demo proof link
    advance(page, 8200)
    page.locator('[data-testid="biyoo-eng-ratify-proof"]').click()
    page.clock.run_for(300)
    m_proud_proof = get_biyoo_meta(page)
    print(f"[1c. proof-opened -> proud] state={m_proud_proof['state']} expr={m_proud_proof['expr']} bubble={m_proud_proof['bubble']!r}", flush=True)
    assert m_proud_proof["state"] == "proud" and m_proud_proof["expr"] == "proud"
    snap(page, "1280-proud-proof")

    # Change role to "Just looking" from Q&A panel
    page.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    page.locator('[data-testid="biyoo-qa-role-just-looking"]').wait_for(state="visible", timeout=5000)
    page.locator('[data-testid="biyoo-qa-role-just-looking"]').click()
    page.clock.run_for(200)
    m_jl = get_biyoo_meta(page)
    saved_role_jl = page.evaluate("() => localStorage.getItem('biyoo_visitor_role')")
    print(f"[1d. just-looking from panel] role={saved_role_jl} tourActive={m_jl['tourActive']}", flush=True)
    assert saved_role_jl == "just-looking" and m_jl["tourActive"] == "false"
    ctx.close()

    # ================================================================
    # 2. RECRUITER INTENT + 60S TOUR + EXCITED + NEXT/FINISH/EXIT + RESTORE
    # ================================================================
    ctx_t = browser.new_context(viewport={"width": 1280, "height": 800})
    pg_t = ctx_t.new_page()
    pg_t.on("pageerror", lambda e: errors.append(f"t:{e}"))
    pg_t.clock.install(time="2026-12-06T14:00:00")
    pg_t.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_t.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(pg_t, use_clock=True)

    # Move Biyoo first via Shift+Arrow so we prove Finish & Exit restore non-default position too!
    pg_t.locator('[data-testid="biyoo-silhouette-hitbox"]').focus()
    for _ in range(4):
        pg_t.keyboard.press("Shift+ArrowLeft")
        pg_t.keyboard.press("Shift+ArrowUp")
    pg_t.clock.run_for(150)
    pre_tour_meta = get_biyoo_meta(pg_t)
    pre_x, pre_y = pre_tour_meta["left"], pre_tour_meta["top"]

    # Wait ~6s idle -> "Who's visiting?" -> click Recruiter
    advance(pg_t, 6500)
    pg_t.locator('[data-testid="biyoo-role-recruiter"]').wait_for(state="visible", timeout=5000)
    pg_t.locator('[data-testid="biyoo-role-recruiter"]').click()
    pg_t.clock.run_for(200)
    pg_t.locator('[data-testid="biyoo-tour-start"]').wait_for(state="visible", timeout=5000)
    assert pg_t.evaluate("() => localStorage.getItem('biyoo_visitor_role')") == "recruiter"
    snap(pg_t, "1280-recruiter-offer")

    # Start tour -> Step 1 (#edge-cloud) with mood == excited + pointing arm
    pg_t.locator('[data-testid="biyoo-tour-start"]').click()
    pg_t.clock.run_for(500)
    s1 = get_biyoo_meta(pg_t)
    print(f"[2a. tour step 1] expr={s1['expr']} armL={s1['armLTransform']!r} step={s1['tourStep']} pos=({s1['left']:.1f},{s1['top']:.1f})", flush=True)
    assert s1["tourActive"] == "true" and s1["tourStep"] == "0"
    assert s1["state"] == "excited" and s1["expr"] == "excited"
    assert "rotate(68deg)" in s1["armLTransform"]
    assert abs(s1["left"] - pre_x) > 50  # moved beside section
    assert pg_t.locator('[data-testid="biyoo-tour-next"]').is_visible()
    assert pg_t.locator('[data-testid="biyoo-tour-skip"]').is_visible()
    assert pg_t.locator('[data-testid="biyoo-tour-exit"]').is_visible()
    snap(pg_t, "1280-tour-step1-excited")

    # Step 2 (#ratify)
    pg_t.locator('[data-testid="biyoo-tour-next"]').click()
    pg_t.clock.run_for(500)
    s2 = get_biyoo_meta(pg_t)
    print(f"[2b. tour step 2] step={s2['tourStep']} bubble={s2['bubble']!r}", flush=True)
    assert s2["tourStep"] == "1" and "68" in (s2["bubble"] or "")
    snap(pg_t, "1280-tour-step2-ratify")

    # Step 3 (#iac-verifier)
    pg_t.locator('[data-testid="biyoo-tour-next"]').click()
    pg_t.clock.run_for(500)
    s3 = get_biyoo_meta(pg_t)
    print(f"[2c. tour step 3] step={s3['tourStep']} bubble={s3['bubble']!r}", flush=True)
    assert s3["tourStep"] == "2" and "277" in (s3["bubble"] or "")
    snap(pg_t, "1280-tour-step3-z3")

    # Step 4 (#contact + Resume PDF verified in public/)
    pg_t.locator('[data-testid="biyoo-tour-next"]').click()
    pg_t.clock.run_for(500)
    s4 = get_biyoo_meta(pg_t)
    resume_href = pg_t.locator('[data-testid="biyoo-tour-resume-link"]').get_attribute("href")
    resume_resp = pg_t.request.get(f"{BASE_PROD}{resume_href}")
    print(f"[2d. tour step 4] step={s4['tourStep']} resume={resume_href!r} status={resume_resp.status}", flush=True)
    assert s4["tourStep"] == "3" and resume_href == "/resume/Sumit-Mahajan-Backend.pdf" and resume_resp.status == 200
    assert pg_t.locator('[data-testid="biyoo-tour-contact-link"]').is_visible()
    snap(pg_t, "1280-tour-step4-resume-contact")

    # Finish -> proud + exact pre-tour position restored!
    pg_t.locator('[data-testid="biyoo-tour-next"]').click()
    pg_t.clock.run_for(300)
    s_done = get_biyoo_meta(pg_t)
    print(f"[2e. tour finish -> proud + restore] state={s_done['state']} expr={s_done['expr']} pos=({s_done['left']:.1f},{s_done['top']:.1f}) pre=({pre_x:.1f},{pre_y:.1f})", flush=True)
    assert s_done["tourActive"] == "false"
    assert s_done["state"] == "proud" and s_done["expr"] == "proud"
    assert abs(s_done["left"] - pre_x) <= 2 and abs(s_done["top"] - pre_y) <= 2
    snap(pg_t, "1280-tour-finished-proud")

    # Also test mid-tour Exit button from panel -> Step 2 -> Exit restores pre-tour position
    pg_t.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    pg_t.locator('[data-testid="biyoo-qa-role-recruiter"]').wait_for(state="visible", timeout=5000)
    pg_t.locator('[data-testid="biyoo-qa-role-recruiter"]').click()
    pg_t.locator('[data-testid="biyoo-tour-start"]').click()
    pg_t.clock.run_for(400)
    pg_t.locator('[data-testid="biyoo-tour-next"]').click()
    pg_t.clock.run_for(400)
    pg_t.locator('[data-testid="biyoo-tour-exit"]').click()
    pg_t.clock.run_for(300)
    s_exit = get_biyoo_meta(pg_t)
    print(f"[2f. mid-tour exit] tourActive={s_exit['tourActive']} pos=({s_exit['left']:.1f},{s_exit['top']:.1f})", flush=True)
    assert s_exit["tourActive"] == "false"
    assert abs(s_exit["left"] - pre_x) <= 2 and abs(s_exit["top"] - pre_y) <= 2
    ctx_t.close()

    # ================================================================
    # 3. VISIT MEMORY CALLOUTS (SKIPPED vs VIEWED, MAX 2, NO REPEAT)
    # ================================================================
    ctx_m = browser.new_context(viewport={"width": 1280, "height": 800})
    pg_m = ctx_m.new_page()
    pg_m.on("pageerror", lambda e: errors.append(f"m:{e}"))
    pg_m.clock.install(time="2026-12-06T14:00:00")
    pg_m.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_m.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(pg_m, use_clock=True)

    # Dismiss hero prompt timing cleanly by jumping past hero to #iac-verifier (skipping #ratify and #edge-cloud)
    pg_m.evaluate("document.getElementById('iac-verifier')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    pg_m.clock.run_for(400)
    m_skip1 = get_biyoo_meta(pg_m)
    print(f"[3a. skip #ratify -> #iac-verifier] count={m_skip1['memoryCount']} bubble={m_skip1['bubble']!r}", flush=True)
    assert m_skip1["memoryCount"] == 1 and "skipped Raft" in (m_skip1["bubble"] or "")
    snap(pg_m, "1280-memory-skipped-raft")

    # Wait >8s cooldown, scroll to #contact (still skipped #edge-cloud) -> 2nd memory callout
    advance(pg_m, 8500)
    pg_m.evaluate("document.getElementById('contact')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    pg_m.clock.run_for(400)
    m_skip2 = get_biyoo_meta(pg_m)
    print(f"[3b. 2nd skip #contact] count={m_skip2['memoryCount']} bubble={m_skip2['bubble']!r}", flush=True)
    assert m_skip2["memoryCount"] == 2 and (
        "Edge-Cloud" in (m_skip2["bubble"] or "")
        or "iac-verifier" in (m_skip2["bubble"] or "")
    )

    # Wait >8s cooldown, visit #hero-scene -> #side-quests -> must NOT exceed max 2 and must NOT repeat
    advance(pg_m, 8500)
    pg_m.evaluate("window.scrollTo(0, 0)")
    pg_m.clock.run_for(400)
    advance(pg_m, 8500)
    pg_m.evaluate("document.getElementById('side-quests')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    pg_m.clock.run_for(400)
    m_cap = get_biyoo_meta(pg_m)
    print(f"[3c. max 2 enforced] count={m_cap['memoryCount']} bubble={m_cap['bubble']!r}", flush=True)
    assert m_cap["memoryCount"] == 2
    assert "skipped Raft" not in (m_cap["bubble"] or "") and "skipped Edge-Cloud" not in (m_cap["bubble"] or "")
    ctx_m.close()

    # All 3 flagships viewed -> viewed memory callout at #contact
    ctx_v = browser.new_context(viewport={"width": 1280, "height": 800})
    pg_v = ctx_v.new_page()
    pg_v.on("pageerror", lambda e: errors.append(f"v:{e}"))
    pg_v.clock.install(time="2026-12-06T14:00:00")
    pg_v.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_v.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(pg_v, use_clock=True)

    for sec in ["edge-cloud", "ratify", "iac-verifier"]:
        pg_v.evaluate(f"document.getElementById('{sec}')?.scrollIntoView({{ behavior: 'instant', block: 'center' }})")
        pg_v.clock.run_for(400)
        advance(pg_v, 8500)
    # 3 unprompted section bubbles fired; interact with Biyoo so post-interaction memory callout at #contact fires cleanly
    pg_v.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    pg_v.clock.run_for(200)
    pg_v.keyboard.press("Escape")
    pg_v.clock.run_for(200)
    pg_v.evaluate("document.getElementById('readers-record')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    pg_v.clock.run_for(400)
    advance(pg_v, 8500)
    pg_v.evaluate("document.getElementById('contact')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    pg_v.clock.run_for(400)
    m_viewed = get_biyoo_meta(pg_v)
    viewed_ls = pg_v.evaluate("() => JSON.parse(localStorage.getItem('biyoo_viewed_sections') || '[]')")
    print(f"[3d. all viewed memory] viewed={viewed_ls} count={m_viewed['memoryCount']} bubble={m_viewed['bubble']!r}", flush=True)
    assert set(viewed_ls) == {"edge-cloud", "ratify", "iac-verifier"}
    assert m_viewed["memoryCount"] == 1 and "all 3 flagships" in (m_viewed["bubble"] or "")
    ctx_v.close()

    # ================================================================
    # 4. SECOND VISIT: NOTHING SHOWN AT 6s (NEVER ON RETURN VISITS)
    # ================================================================
    ctx_r = browser.new_context(viewport={"width": 1280, "height": 800})
    pg_r = ctx_r.new_page()
    pg_r.add_init_script("localStorage.setItem('biyoo_visit_count', '1');")  # mount increments to 2
    pg_r.clock.install(time="2026-12-06T14:00:00")
    pg_r.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_r.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    advance(pg_r, 8500)
    m_ret = get_biyoo_meta(pg_r)
    assert pg_r.locator('[data-testid="biyoo-role-recruiter"]').count() == 0
    print(f"[4. 2nd visit no onboarding] intent_chips={pg_r.locator('[data-testid=\"biyoo-role-recruiter\"]').count()} state={m_ret['state']}", flush=True)
    ctx_r.close()

    # ================================================================
    # 5. REDUCED MOTION (no smooth scroll + mood changes still happen)
    # ================================================================
    ctx_rm = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    pg_rm = ctx_rm.new_page()
    pg_rm.add_init_script("""(() => {
        const origScroll = Element.prototype.scrollIntoView;
        window.__scrollBehaviors = [];
        Element.prototype.scrollIntoView = function(arg) {
            window.__scrollBehaviors.push(typeof arg === 'object' && arg ? arg.behavior : 'default');
            return origScroll.apply(this, arguments);
        };
    })();""")
    pg_rm.clock.install(time="2026-12-06T14:00:00")
    pg_rm.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_rm.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(pg_rm, use_clock=True)
    advance(pg_rm, 6500)
    pg_rm.locator('[data-testid="biyoo-role-recruiter"]').click()
    pg_rm.locator('[data-testid="biyoo-tour-start"]').click()
    pg_rm.clock.run_for(300)
    rm_behaviors = pg_rm.evaluate("() => window.__scrollBehaviors")
    rm_s1 = get_biyoo_meta(pg_rm)
    snap(pg_rm, "1280-reduced-motion-tour")
    print(f"[5. reduced-motion tour] behaviors={rm_behaviors} expr={rm_s1['expr']} armL={rm_s1['armLTransform']!r}", flush=True)
    assert rm_s1["expr"] == "excited"
    assert "smooth" not in rm_behaviors and "auto" in rm_behaviors
    ctx_rm.close()

    # ================================================================
    # 6. MOBILE 375x812: 6s prompt, Engineer, Tour steps + screenshots
    # ================================================================
    ctx_mob = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    pg_mob = ctx_mob.new_page()
    pg_mob.on("pageerror", lambda e: errors.append(f"mob:{e}"))
    pg_mob.clock.install(time="2026-12-06T14:00:00")
    pg_mob.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(pg_mob, use_clock=True)

    advance(pg_mob, 6500)
    pg_mob.locator('[data-testid="biyoo-role-recruiter"]').wait_for(state="visible", timeout=5000)
    snap(pg_mob, "375-intent-prompt")

    # Engineer check at 375
    pg_mob.locator('[data-testid="biyoo-role-engineer"]').click()
    pg_mob.clock.run_for(200)
    pg_mob.locator('[data-testid="biyoo-eng-ratify-repo"]').wait_for(state="visible", timeout=5000)
    snap(pg_mob, "375-engineer-links")

    # Tour at 375 via panel switcher
    pg_mob.locator('[data-testid="biyoo-silhouette-hitbox"]').dblclick(force=True)
    pg_mob.locator('[data-testid="biyoo-qa-role-recruiter"]').click()
    pg_mob.locator('[data-testid="biyoo-tour-start"]').click()
    pg_mob.clock.run_for(500)
    snap(pg_mob, "375-tour-step1-excited")
    pg_mob.locator('[data-testid="biyoo-tour-next"]').click()
    pg_mob.clock.run_for(500)
    pg_mob.locator('[data-testid="biyoo-tour-next"]').click()
    pg_mob.clock.run_for(500)
    pg_mob.locator('[data-testid="biyoo-tour-next"]').click()
    pg_mob.clock.run_for(500)
    snap(pg_mob, "375-tour-step4-resume-contact")
    pg_mob.locator('[data-testid="biyoo-tour-next"]').click()
    pg_mob.clock.run_for(300)
    assert get_biyoo_meta(pg_mob)["expr"] == "proud"

    # Mobile skip memory callout check
    pg_mob.evaluate("window.scrollTo(0, 0)")
    pg_mob.clock.run_for(200)
    ctx_mob2 = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    pg_mob2 = ctx_mob2.new_page()
    pg_mob2.clock.install(time="2026-12-06T14:00:00")
    pg_mob2.goto(BASE_PROD, wait_until="domcontentloaded")
    pg_mob2.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    wait_for_worlds(pg_mob2, use_clock=True)
    # On 375px, scroll straight from hero to #contact (block='start' stays <98.5% scroll so #contact dominates cleanly with Raft skipped)
    pg_mob2.clock.run_for(400)
    pg_mob2.evaluate("document.getElementById('contact')?.scrollIntoView({ behavior: 'instant', block: 'start' })")
    pg_mob2.clock.run_for(500)
    m_mob2 = get_biyoo_meta(pg_mob2)
    print(f"[6b. 375 skip #ratify -> #contact] count={m_mob2['memoryCount']} bubble={m_mob2['bubble']!r}", flush=True)
    assert "skipped Raft" in (m_mob2["bubble"] or "")
    snap(pg_mob2, "375-memory-skipped-raft")

    ctx_mob2.close()
    ctx_mob.close()
    browser.close()

    assert len(errors) == 0, f"Page errors observed: {errors}"
    print("ALL ONBOARDING, TOUR, MEMORY & PROUD/EXCITED VERIFICATIONS PASSED!", flush=True)
