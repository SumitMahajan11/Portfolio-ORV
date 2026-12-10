"""
Verify Discoverability, Mobile Peek Mode, Overlap Fixes, Guided Pointing,
Sound Audit, and Easter Eggs (7-click & Konami code).

Usage:
  python scripts/biyoo-verify/verify_discoverability_fixes.py http://localhost:3098
"""
import os
import sys
import json
from playwright.sync_api import sync_playwright

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3098"
SCREEN_DIR = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..",
    "..",
    "..",
    "..",
    "Users",
    "SUMIT",
    ".gemini",
    "antigravity",
    "brain",
    "9916d7d6-6547-4e97-a313-5c4d7f357112",
    "scratch",
    "discoverability-screens",
)
# Prefer local temp under %USERPROFILE% if relative fails
USER_SCRATCH = os.path.join(
    os.path.expanduser("~"),
    ".gemini",
    "antigravity",
    "brain",
    "9916d7d6-6547-4e97-a313-5c4d7f357112",
    "scratch",
    "discoverability-screens",
)
os.makedirs(USER_SCRATCH, exist_ok=True)


def snap(page, name: str) -> str:
    path = os.path.join(USER_SCRATCH, f"{name}.png")
    page.screenshot(path=path)
    return path


def boxes_overlap(a, b, pad=0):
    return (
        a["left"] + pad < b["right"]
        and a["right"] - pad > b["left"]
        and a["top"] + pad < b["bottom"]
        and a["bottom"] - pad > b["top"]
    )


def get_overlap_report(page):
    return page.evaluate("""() => {
        const rect = (el) => {
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        const visible = (el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0;
        };
        const bc = document.querySelector('[data-testid="constellation-broadcast"]');
        const bubble = document.querySelector('[data-testid="biyoo-speech-bubble"]');
        const pup = document.querySelector('[data-testid="biyoo-live-puppet"]');
        const heroEls = Array.from(document.querySelectorAll('#hero-scene h1, #hero-scene ul[aria-label="Verified proof"] a, #hero-scene a[data-biyoo-point]'))
            .filter(visible)
            .map(el => ({ tag: el.tagName, text: (el.innerText || '').trim().slice(0, 32), r: rect(el) }));
        const contactEls = Array.from(document.querySelectorAll('#contact input:not([type="hidden"]), #contact textarea, #contact button'))
            .filter(visible)
            .map(el => ({ tag: el.tagName, text: (el.name || el.innerText || '').trim().slice(0, 24), r: rect(el) }));
        const navBtns = Array.from(document.querySelectorAll('header a, header button'))
            .filter(visible)
            .map(el => ({ tag: el.tagName, text: (el.innerText || '').trim().slice(0, 24), r: rect(el) }));
        return {
            vw: window.innerWidth,
            vh: window.innerHeight,
            docSw: document.documentElement.scrollWidth,
            broadcast: bc && visible(bc) ? rect(bc) : null,
            bubble: bubble && visible(bubble) ? rect(bubble) : null,
            puppet: pup && visible(pup) ? rect(pup) : null,
            heroEls,
            contactEls,
            navBtns,
        };
    }""")


def assert_no_hero_overlaps(page, label: str):
    rep = get_overlap_report(page)
    bc = rep["broadcast"]
    bub = rep["bubble"]
    if bc:
        assert bc["left"] >= 0 and bc["right"] <= rep["vw"] + 1, f"{label}: broadcast clipped horizontally {bc}"
        for target in rep["heroEls"] + rep["navBtns"]:
            assert not boxes_overlap(bc, target["r"]), (
                f"{label}: Constellation Broadcast {bc} overlaps {target['tag']}({target['text']!r}) {target['r']}"
            )
    if bub:
        assert bub["left"] >= 0 and bub["right"] <= rep["vw"] + 1, f"{label}: bubble clipped {bub}"
        for target in rep["heroEls"]:
            assert not boxes_overlap(bub, target["r"]), (
                f"{label}: Biyoo bubble {bub} overlaps {target['tag']}({target['text']!r}) {target['r']}"
            )
    print(f"[{label}] broadcast={bc} bubble={bub} docSw={rep['docSw']}/{rep['vw']} -> ZERO HERO/NAV OVERLAP", flush=True)
    return rep


def assert_no_contact_bubble_overlap(page, label: str):
    rep = get_overlap_report(page)
    bub = rep["bubble"]
    if bub:
        for target in rep["contactEls"]:
            assert not boxes_overlap(bub, target["r"]), (
                f"{label}: Biyoo bubble {bub} overlaps contact {target['tag']}({target['text']!r}) {target['r']}"
            )
    print(f"[{label}] contact bubble={bub} -> ZERO CONTACT FIELD/BUTTON OVERLAP", flush=True)


def drag_elem(page, selector: str, target_x: float, target_y: float):
    box = page.locator(selector).bounding_box()
    assert box, f"No bounding box for {selector}"
    sx = box["x"] + min(box["width"] - 8, max(8, box["width"] / 2))
    # Clamp sx inside viewport if peeking from right edge
    vw = page.viewport_size["width"]
    if sx >= vw - 2:
        sx = box["x"] + 18
    sy = box["y"] + box["height"] / 2
    page.mouse.move(sx, sy)
    page.mouse.down()
    steps = 12
    for i in range(1, steps + 1):
        page.mouse.move(sx + (target_x - sx) * i / steps, sy + (target_y - sy) * i / steps)
        page.wait_for_timeout(14)
    page.mouse.up()
    page.wait_for_timeout(1200)


AUDIO_SPY_INIT = """
(() => {
    window.__audioAudit = { calls: [], ctorCount: 0 };
    const OrigAudio = window.Audio;
    window.Audio = function(src) {
        window.__audioAudit.ctorCount += 1;
        const a = new OrigAudio(src);
        const origPlay = a.play.bind(a);
        a.play = function() {
            window.__audioAudit.calls.push({ src: src || a.src, hadGesture: navigator.userActivation ? navigator.userActivation.hasBeenActive : null, ts: Date.now() });
            return origPlay();
        };
        return a;
    };
    window.Audio.prototype = OrigAudio.prototype;
    const protoPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function() {
        window.__audioAudit.calls.push({ src: this.src, via: 'HTMLMediaElement', ts: Date.now() });
        return protoPlay.apply(this, arguments);
    };
})();
"""


with sync_playwright() as p:
    browser = p.chromium.launch()
    errors = []

    # =========================================================================
    # 1. OVERLAP MATRIX AT 1280, 1024, 768, 375, 360x780, 360x640 + SCREENSHOTS
    # =========================================================================
    for vw, vh in [(1280, 800), (1024, 768), (768, 1024), (375, 812), (360, 780), (360, 640)]:
        is_mob = vw <= 480
        ctx = browser.new_context(
            viewport={"width": vw, "height": vh},
            has_touch=is_mob,
            is_mobile=is_mob,
        )
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"{vw}:{e}"))
        page.goto(BASE_URL, wait_until="domcontentloaded")
        page.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
        # Wait ~2.2s on fresh load (no scroll/interaction): BOTH Constellation Broadcast and sound prompt MUST be deferred!
        page.wait_for_timeout(2200)
        rep1 = assert_no_hero_overlaps(page, f"overlap-{vw}x{vh}-hero-initial")
        assert rep1["broadcast"] is None, f"{vw}: Expected Constellation Broadcast to be deferred before scroll/interaction, got {rep1['broadcast']}"
        assert page.locator("#sound-permission-prompt").count() == 0, f"{vw}: Expected sound prompt to be deferred before scroll/interaction"
        snap(page, f"first_load_{vw}x{vh}")

        # Wait to 6.5s so first-visit greeting + intent-prompt bubble shows (never auto-opening panel)
        page.wait_for_timeout(4500)
        assert page.locator('[data-testid="biyoo-qa-panel"]').count() == 0, f"{vw}: Q&A panel must NEVER auto-open"
        bub_text = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text()
        assert "Who's visiting?" in bub_text and ("welcome" in bub_text.lower() or "hi" in bub_text.lower()), (
            f"{vw}: Expected first-visit greeting + Who's visiting?, got {bub_text!r}"
        )
        if vw <= 480:
            bub_box = page.locator('[data-testid="biyoo-speech-bubble"]').bounding_box()
            assert bub_box and bub_box["width"] <= 300, f"375: bubble too wide: {bub_box}"
        assert_no_hero_overlaps(page, f"overlap-{vw}x{vh}-hero-greeting")
        snap(page, f"hero_{vw}x{vh}")

        # Dismiss Biyoo greeting, then trigger first scroll -> Constellation Broadcast & sound prompt appear
        page.locator('[data-testid="biyoo-intent-skip"]').click()
        page.wait_for_timeout(200)
        page.evaluate("window.scrollTo(0, 900)")
        page.locator('[data-testid="constellation-broadcast"]').wait_for(state="visible", timeout=6000)
        page.locator("#sound-permission-prompt").wait_for(state="visible", timeout=6000)
        print(f"[deferred-triggers-{vw}x{vh}] deferred on first load; appeared after scroll/interaction -> OK", flush=True)
        ctx.close()

    # =========================================================================
    # 2. DISCOVERABILITY ("Ask Biyoo" PILL, HIDE ON OPEN, SOUND AUDIT)
    # =========================================================================
    ctx_desk = browser.new_context(viewport={"width": 1280, "height": 800})
    ctx_desk.add_init_script(AUDIO_SPY_INIT)
    page = ctx_desk.new_page()
    page.on("pageerror", lambda e: errors.append(f"desk:{e}"))
    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.locator('[data-testid="biyoo-ask-pill"]').wait_for(state="visible", timeout=15000)

    # Sound audit (fresh load before any gesture)
    sound_btn = page.locator('header button[aria-label*="Sound"]')
    sound_text = sound_btn.inner_text().strip()
    sound_pressed = sound_btn.get_attribute("aria-pressed")
    assert sound_text == "Sound Off" and sound_pressed == "false", (
        f"Expected default Sound Off / aria-pressed=false, got {sound_text!r} / {sound_pressed!r}"
    )
    # Trigger scroll & mouse moves without click/keydown gesture -> 0 audio calls
    page.evaluate("window.scrollTo(0, 1200)")
    page.wait_for_timeout(600)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(400)
    audit_fresh = page.evaluate("() => window.__audioAudit")
    assert len(audit_fresh["calls"]) == 0, f"Sound played before gesture! {audit_fresh}"
    print(f"[sound-audit-fresh] label={sound_text!r} pressed={sound_pressed} pre_gesture_calls={len(audit_fresh['calls'])}", flush=True)

    # Also test reload with persisted localStorage sound_pref="on": still 0 calls pre-gesture!
    ctx_snd = browser.new_context(viewport={"width": 1280, "height": 800})
    ctx_snd.add_init_script(AUDIO_SPY_INIT + '\nlocalStorage.setItem("sound_pref", "on");')
    p_snd = ctx_snd.new_page()
    p_snd.goto(BASE_URL, wait_until="domcontentloaded")
    p_snd.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    p_snd.wait_for_timeout(1200)
    p_snd.evaluate("window.scrollTo(0, 1800)")
    p_snd.wait_for_timeout(600)
    audit_persisted = p_snd.evaluate("() => window.__audioAudit")
    assert len(audit_persisted["calls"]) == 0, f"Pre-gesture audio fired when sound_pref=on! {audit_persisted}"
    print(f"[sound-audit-persisted-on] label={p_snd.locator('header button[aria-label*=\"Sound\"]').inner_text().strip()!r} pre_gesture_calls={len(audit_persisted['calls'])}", flush=True)
    ctx_snd.close()

    # Click Ask Biyoo pill -> Q&A opens and pill hides
    assert page.locator('[data-testid="biyoo-qa-panel"]').count() == 0
    page.locator('[data-testid="biyoo-ask-pill"]').click()
    page.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=5000)
    assert page.locator('[data-testid="biyoo-ask-pill"]').count() == 0, "Ask Biyoo pill must hide while panel is open"
    print("[discoverability] Ask Biyoo pill visible when closed, opens Q&A, hidden while open -> OK", flush=True)

    # =========================================================================
    # 3. GUIDED POINTING ("Show me ->") NORMAL & REDUCED MOTION
    # =========================================================================
    inp = page.locator('[data-testid="biyoo-qa-input"]')
    inp.fill("What is Ratify?")
    inp.press("Enter")
    page.locator('[data-testid="biyoo-qa-show-me"]').wait_for(state="visible", timeout=8000)
    pre_y = page.evaluate("window.scrollY")
    page.locator('[data-testid="biyoo-qa-show-me"]').click()
    page.wait_for_timeout(900)
    assert page.locator('[data-testid="biyoo-qa-panel"]').count() == 0, "Show me should close modal and scroll"
    post_y = page.evaluate("window.scrollY")
    assert post_y > pre_y + 300, f"Expected smooth scroll to #ratify, scrollY={pre_y}->{post_y}"
    arm_t = page.locator('[data-testid="biyoo-arm-l-group"]').evaluate("el => el.style.transform")
    assert "68deg" in (arm_t or ""), f"Expected Biyoo to point left arm at #ratify, transform={arm_t!r}"
    print(f"[show-me-normal] scrolled {pre_y:.0f}->{post_y:.0f}, pointingArmTransform={arm_t!r}", flush=True)
    snap(page, "show_me_pointing_1280")

    # Wait 5s for ShowMe hold to settle & clear cooldown for easter eggs
    page.wait_for_timeout(8500)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(500)

    # =========================================================================
    # 4. EASTER EGGS (7 RAPID CLICKS + KONAMI CODE) & Q&A NEVER BLOCKED
    # =========================================================================
    # Dismiss any non-normal bubble state first
    page.locator('[data-testid="biyoo-silhouette-hitbox"]').scroll_into_view_if_needed()
    # Wait for 8s cooldown clear after return-to-top
    page.wait_for_timeout(8500)
    hitbox = page.locator('[data-testid="biyoo-silhouette-hitbox"]')
    for _ in range(7):
        hitbox.click(force=True)
        page.wait_for_timeout(90)
    page.wait_for_timeout(350)
    egg1_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
    egg1_bub = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text()
    assert egg1_state == "surprised", f"Expected surprised after 7 clicks, got {egg1_state}"
    assert "seven" in egg1_bub.lower(), f"Expected 7-click reaction, got {egg1_bub!r}"
    # Verify Q&A is STILL completely unblocked after 7 clicks
    if page.locator('[data-testid="biyoo-qa-panel"]').count() == 0:
        page.locator('[data-testid="biyoo-ask-pill"]').click()
        page.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=5000)
    page.locator('[data-testid="biyoo-qa-input"]').fill("What tools did Sumit use in Edge-Cloud?")
    page.locator('[data-testid="biyoo-qa-input"]').press("Enter")
    page.locator('[data-testid="biyoo-qa-receipt-link"]').first.wait_for(state="visible", timeout=6000)
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    print(f"[easter-egg-7clicks] state={egg1_state}, bubble={egg1_bub!r}, qa_unblocked=True", flush=True)

    # Konami code: verify cooldown FIRST (<8s since 7clicks -> cooldown respected), then >8s -> triggers
    def send_konami(pg):
        for k in ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]:
            pg.keyboard.press(k)
            pg.wait_for_timeout(30)

    # Blur active element so focus is not on input/button before Konami test
    page.evaluate("document.activeElement?.blur?.()")
    send_konami(page)
    page.wait_for_timeout(200)
    cd_bub = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text()
    assert cd_bub == egg1_bub, f"Expected 8s cooldown to block back-to-back Konami bubble, got {cd_bub!r}"

    page.wait_for_timeout(8500)
    page.evaluate("document.activeElement?.blur?.()")
    send_konami(page)
    page.wait_for_timeout(300)
    egg2_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
    egg2_bub = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text()
    assert egg2_state == "excited", f"Expected excited after Konami, got {egg2_state}"
    assert "cheat" in egg2_bub.lower() or "up-up" in egg2_bub.lower(), f"Expected Konami line, got {egg2_bub!r}"
    # Verify Q&A still opens & answers immediately
    page.locator('[data-testid="biyoo-ask-pill"]').click()
    page.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=5000)
    assert page.locator('[data-testid="biyoo-qa-input"]').is_enabled()
    print(f"[easter-egg-konami] cooldown_respected=True, state={egg2_state}, bubble={egg2_bub!r}, qa_unblocked=True", flush=True)
    ctx_desk.close()

    # Reduced motion check for Show me ->
    ctx_rm = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    p_rm = ctx_rm.new_page()
    p_rm.goto(BASE_URL, wait_until="domcontentloaded")
    p_rm.locator('[data-testid="biyoo-ask-pill"]').wait_for(state="visible", timeout=15000)
    p_rm.locator('[data-testid="biyoo-ask-pill"]').click()
    p_rm.locator('[data-testid="biyoo-qa-input"]').fill("Tell me about iac-verifier")
    p_rm.locator('[data-testid="biyoo-qa-input"]').press("Enter")
    p_rm.locator('[data-testid="biyoo-qa-show-me"]').first.wait_for(state="visible", timeout=6000)
    p_rm.locator('[data-testid="biyoo-qa-show-me"]').first.click()
    p_rm.wait_for_timeout(200)
    rm_y = p_rm.evaluate("window.scrollY")
    rm_trans = p_rm.locator('[data-testid="global-biyoo-container"]').evaluate("el => el.style.transition")
    assert rm_y > 300 and rm_trans == "", f"Expected instant jump under reduced motion: scrollY={rm_y}, trans={rm_trans!r}"
    print(f"[show-me-reduced-motion] instant_scrollY={rm_y:.0f}, transition={rm_trans!r}", flush=True)
    ctx_rm.close()

    # =========================================================================
    # 5. MOBILE: NO PEEK/STRIP, FIRST-VISIT HINT (~4s + STORAGE FALLBACK), CONTACT
    # =========================================================================
    # 5a. First-visit tap hint with localStorage available
    ctx_hint = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    p_hint = ctx_hint.new_page()
    p_hint.on("pageerror", lambda e: errors.append(f"mob-hint:{e}"))
    p_hint.goto(BASE_URL, wait_until="domcontentloaded")
    p_hint.locator('[data-testid="biyoo-tap-hint"]').wait_for(state="visible", timeout=5000)
    assert p_hint.locator('[data-testid="biyoo-tap-hint-ring"]').is_visible()
    assert p_hint.evaluate("() => localStorage.getItem('biyoo_tap_hint_seen')") == "1"
    p_hint.wait_for_timeout(4300)
    assert p_hint.locator('[data-testid="biyoo-tap-hint"]').count() == 0, "Tap hint must auto-hide after ~4s"
    p_hint.reload(wait_until="domcontentloaded")
    p_hint.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    p_hint.wait_for_timeout(500)
    assert p_hint.locator('[data-testid="biyoo-tap-hint"]').count() == 0, "Tap hint must never show again after first visit"
    ctx_hint.close()

    # 5b. First-visit tap hint when localStorage is unavailable (throws SecurityError)
    ctx_nostor = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    ctx_nostor.add_init_script("""
        Object.defineProperty(window, 'localStorage', {
            get() { throw new DOMException('Storage disabled', 'SecurityError'); }
        });
    """)
    p_ns = ctx_nostor.new_page()
    p_ns.on("pageerror", lambda e: errors.append(f"mob-nostor:{e}"))
    p_ns.goto(BASE_URL, wait_until="domcontentloaded")
    p_ns.locator('[data-testid="biyoo-tap-hint"]').wait_for(state="visible", timeout=5000)
    p_ns.wait_for_timeout(4300)
    assert p_ns.locator('[data-testid="biyoo-tap-hint"]').count() == 0, "Tap hint must still auto-hide when storage is unavailable"
    ctx_nostor.close()

    # 5c. Tap Biyoo opens Q&A directly + Contact drag without drag-chatter
    ctx_mob = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    ctx_mob.add_init_script('localStorage.setItem("biyoo_visit_count", "2"); localStorage.setItem("biyoo_intent_dismissed", "true"); sessionStorage.setItem("biyoo_fake_hour", "14");')
    p_mob = ctx_mob.new_page()
    p_mob.on("pageerror", lambda e: errors.append(f"mob:{e}"))
    p_mob.goto(BASE_URL, wait_until="domcontentloaded")
    p_mob.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
    p_mob.wait_for_timeout(600)

    cont = p_mob.locator('[data-testid="global-biyoo-container"]')
    assert cont.get_attribute("data-biyoo-peek-mode") == "false"
    assert cont.get_attribute("data-biyoo-peek-tucked") == "false"
    assert p_mob.locator('#biyoo-ask-pill, #biyoo-quiet-toggle, #biyoo-reset-position, .biyoo-controls-row').count() == 0

    # Tap Biyoo opens Q&A panel directly
    p_mob.locator('[data-testid="biyoo-silhouette-hitbox"]').tap()
    p_mob.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=5000)
    p_mob.keyboard.press("Escape")
    p_mob.wait_for_timeout(200)

    # Scroll to #contact and check drag + bubble never covering contact fields/buttons
    p_mob.evaluate("document.querySelector('#contact').scrollIntoView({ behavior: 'auto' })")
    p_mob.wait_for_timeout(1200)
    assert_no_contact_bubble_overlap(p_mob, "mobile-contact-bubble")
    snap(p_mob, "mobile_contact_375")

    drag_elem(p_mob, '[data-testid="biyoo-silhouette-hitbox"]', 110, 500)
    assert cont.get_attribute("data-biyoo-positioned") == "true", "Expected drag to reposition Biyoo"
    assert p_mob.locator('[data-testid="biyoo-speech-bubble"]').count() == 0, "Drag-chatter bubbles must be suppressed on mobile"
    print("[mobile-375] tap-opens-QA + hint + no-strip + drag-chatter-suppressed -> OK", flush=True)
    ctx_mob.close()

    # =========================================================================
    # 6. MOBILE VIEWPORTS (360x780, 360x640, 390x844, 320x640):
    #    NO STRIP, 72px REST, SOUND TOAST, 5-POINT DRAG AVOIDANCE, 3s BUBBLES, HEADER
    # =========================================================================
    for n_vw, n_vh in [(360, 780), (360, 640), (390, 844), (320, 640)]:
        ctx_n = browser.new_context(viewport={"width": n_vw, "height": n_vh}, has_touch=True, is_mobile=True)
        pn = ctx_n.new_page()
        pn.on("pageerror", lambda e: errors.append(f"narrow-{n_vw}x{n_vh}:{e}"))
        pn.goto(BASE_URL, wait_until="domcontentloaded")
        pn.locator('[data-testid="biyoo-live-puppet"]').wait_for(state="visible", timeout=15000)
        pn.wait_for_timeout(500)

        # Trigger sound toast via small scroll (not tapping Biyoo, since tap opens Q&A)
        pn.evaluate("window.scrollTo(0, 80)")
        pn.wait_for_timeout(1700)
        pn.evaluate("window.scrollTo(0, 0)")
        pn.wait_for_timeout(300)

        def collect_mobile_state():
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
                const proofCards = Array.from(document.querySelectorAll('#hero-scene ul[aria-label="Verified proof"] li'))
                    .map((el, i) => ({ index: i, rect: r(el) }));
                const stripEls = ['#biyoo-ask-pill', '#biyoo-quiet-toggle', '#biyoo-reset-position', '.biyoo-controls-row']
                    .map(sel => ({ sel, count: document.querySelectorAll(sel).length, rect: r(document.querySelector(sel)) }))
                    .filter(x => x.count > 0 || x.rect !== null);
                const soundBtns = Array.from(document.querySelectorAll('#sound-permission-prompt button'))
                    .map(el => {
                        const pill = el.querySelector('.sound-prompt-pill');
                        return {
                            text: (el.innerText || '').trim(),
                            rect: r(el),
                            pillRect: r(pill),
                        };
                    });
                return {
                    vw: window.innerWidth,
                    vh: window.innerHeight,
                    docSw: document.documentElement.scrollWidth,
                    puppet: r(document.querySelector('[data-testid="biyoo-live-puppet"]')),
                    soundPrompt: r(document.querySelector('#sound-permission-prompt')),
                    soundBtns,
                    ctas,
                    proofCards,
                    stripEls,
                };
            }""")

        narrow_rep = collect_mobile_state()
        assert narrow_rep["docSw"] == n_vw, f"{n_vw}x{n_vh}: docScrollWidth={narrow_rep['docSw']} != {n_vw}"
        assert len(narrow_rep["stripEls"]) == 0, f"{n_vw}x{n_vh}: Expected zero strip elements, got {narrow_rep['stripEls']}"
        pup = narrow_rep["puppet"]
        assert pup and 68 <= pup["width"] <= 76 and 68 <= pup["height"] <= 76, (
            f"{n_vw}x{n_vh}: Expected ~72px Biyoo on mobile, got {pup}"
        )
        assert pup["left"] >= 8 and pup["top"] >= 8 and pup["right"] <= n_vw - 8 and pup["bottom"] <= n_vh - 12, (
            f"{n_vw}x{n_vh}: Biyoo outside safe margins: {pup}"
        )
        for cta in narrow_rep["ctas"]:
            assert not boxes_overlap(pup, cta["rect"]), f"{n_vw}x{n_vh}: Biyoo overlaps CTA {cta}: {pup}"
        for card in narrow_rep["proofCards"]:
            assert not boxes_overlap(pup, card["rect"]), f"{n_vw}x{n_vh}: Biyoo overlaps proof card #{card['index']}: {pup}"

        toast = narrow_rep["soundPrompt"]
        assert toast is not None, f"{n_vw}x{n_vh}: Expected sound toast after scroll interaction"
        assert toast["bottom"] <= n_vh - 12, f"{n_vw}x{n_vh}: Sound toast too close to bottom bar: {toast}"
        assert not boxes_overlap(toast, pup), f"{n_vw}x{n_vh}: Sound toast overlaps Biyoo: toast={toast}, pup={pup}"
        sbtns = narrow_rep["soundBtns"]
        assert len(sbtns) == 2, f"{n_vw}x{n_vh}: Expected 2 sound buttons, got {sbtns}"
        for sb in sbtns:
            br = sb["rect"]
            pr = sb["pillRect"]
            assert br and br["width"] >= 44 and br["height"] >= 44, (
                f"{n_vw}x{n_vh}: Sound button {sb['text']!r} hit box < 44px: {br}"
            )
            assert pr and pr["height"] <= 26, (
                f"{n_vw}x{n_vh}: Sound button {sb['text']!r} visible pill grew unexpectedly: {pr}"
            )
            for card in narrow_rep["proofCards"]:
                assert not boxes_overlap(br, card["rect"]), f"{n_vw}x{n_vh}: Sound button {sb['text']!r} overlaps proof card #{card['index']}: btn={br}, card={card['rect']}"
            for cta in narrow_rep["ctas"]:
                assert not boxes_overlap(br, cta["rect"]), f"{n_vw}x{n_vh}: Sound button {sb['text']!r} overlaps CTA {cta}: btn={br}"
        assert not boxes_overlap(sbtns[0]["rect"], sbtns[1]["rect"]), (
            f"{n_vw}x{n_vh}: Sound buttons overlap each other: {sbtns}"
        )
        for card in narrow_rep["proofCards"]:
            assert not boxes_overlap(toast, card["rect"]), f"{n_vw}x{n_vh}: Sound toast overlaps proof card #{card['index']}: toast={toast}, card={card['rect']}"
        for cta in narrow_rep["ctas"]:
            assert not boxes_overlap(toast, cta["rect"]), f"{n_vw}x{n_vh}: Sound toast overlaps CTA {cta}: toast={toast}"

        # 5 spread drag positions: top-left, mid, over proof card, over CTAs, bottom-right
        proof1 = narrow_rep["proofCards"][1]["rect"]
        cta0 = narrow_rep["ctas"][0]["rect"]
        drag_targets = [
            ("top-left", 42, 82),
            ("mid", n_vw / 2, n_vh / 2),
            ("over-proof", (proof1["left"] + proof1["right"]) / 2, (proof1["top"] + proof1["bottom"]) / 2),
            ("over-cta", (cta0["left"] + cta0["right"]) / 2, (cta0["top"] + cta0["bottom"]) / 2),
            ("bottom-right", n_vw - 36, n_vh - 36),
        ]
        for pos_name, tx, ty in drag_targets:
            drag_elem(pn, '[data-testid="biyoo-silhouette-hitbox"]', tx, ty)
            assert pn.locator('[data-testid="biyoo-speech-bubble"]').count() == 0, (
                f"{n_vw}x{n_vh} ({pos_name}): Drag-chatter bubble must be suppressed on mobile"
            )
            after_drag = collect_mobile_state()
            assert after_drag["docSw"] == n_vw, f"{n_vw}x{n_vh} ({pos_name}): docSw={after_drag['docSw']} != {n_vw}"
            dp = after_drag["puppet"]
            for cta in after_drag["ctas"]:
                assert not boxes_overlap(dp, cta["rect"]), f"{n_vw}x{n_vh} ({pos_name}): Biyoo {dp} overlaps CTA {cta}"
            for card in after_drag["proofCards"]:
                assert not boxes_overlap(dp, card["rect"]), f"{n_vw}x{n_vh} ({pos_name}): Biyoo {dp} overlaps proof card #{card['index']}"
            if after_drag["soundPrompt"]:
                assert not boxes_overlap(dp, after_drag["soundPrompt"]), (
                    f"{n_vw}x{n_vh} ({pos_name}): Biyoo {dp} overlaps Sound toast {after_drag['soundPrompt']}"
                )

        # Bubble checks on mobile: trigger normal section bubble, verify pointer-events none except close, Sound toast hidden while bubble visible, auto-dismiss ~3s
        pn.locator('#edge-cloud').wait_for(state="attached", timeout=10000)
        pn.evaluate("document.getElementById('edge-cloud')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        pn.locator('[data-testid="biyoo-speech-bubble"]').wait_for(state="visible", timeout=6000)
        assert pn.locator('[data-testid="biyoo-speech-bubble"]').count() == 1
        assert pn.locator('#sound-permission-prompt').count() == 0 or not pn.locator('#sound-permission-prompt').is_visible(), (
            f"{n_vw}x{n_vh}: Sound toast must not be visible while a bubble is visible"
        )
        bub_pe = pn.evaluate("""() => {
            const b = document.querySelector('[data-testid="biyoo-speech-bubble"]');
            const closeBtn = b.querySelector('button[aria-label="Dismiss speech bubble"]');
            return {
                bubblePE: getComputedStyle(b).pointerEvents,
                closePE: closeBtn ? getComputedStyle(closeBtn).pointerEvents : null,
            };
        }""")
        assert bub_pe["bubblePE"] == "none", f"{n_vw}x{n_vh}: Bubble must have pointer-events: none, got {bub_pe}"
        assert bub_pe["closePE"] == "auto", f"{n_vw}x{n_vh}: Close button must have pointer-events: auto, got {bub_pe}"
        # Verify CTA tap is never blocked while bubble is visible (even if bubble were positioned over a CTA)
        pn.evaluate("window.scrollTo(0, 0)")
        pn.wait_for_timeout(120)
        cta_blocked = pn.evaluate("""() => {
            const ctas = Array.from(document.querySelectorAll('#hero-scene > div a[data-biyoo-point]'))
                .filter(el => !el.closest('ul[aria-label="Verified proof"]'));
            return ctas.some(el => {
                const r = el.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return hit && !!hit.closest('[data-testid="biyoo-speech-bubble"]');
            });
        }""")
        assert not cta_blocked, f"{n_vw}x{n_vh}: Bubble must never block taps on CTAs"
        pn.wait_for_timeout(3300)
        assert pn.locator('[data-testid="biyoo-speech-bubble"]').count() == 0, (
            f"{n_vw}x{n_vh}: Mobile normal bubble must auto-dismiss in ~3s"
        )

        # Dismiss sound toast once -> verify it stays dismissed
        if pn.locator('#sound-permission-prompt').is_visible():
            pn.locator('#sound-permission-prompt .sound-prompt-btn-dismiss').tap()
            pn.wait_for_timeout(200)
            assert pn.locator('#sound-permission-prompt').count() == 0

        # Tap Biyoo directly -> Q&A panel opens -> check header controls (44px, within panel width) + quiet toggle + reset + chips
        pn.locator('[data-testid="biyoo-silhouette-hitbox"]').tap()
        pn.locator('[data-testid="biyoo-qa-panel"]').wait_for(state="visible", timeout=8000)
        pn.wait_for_timeout(320)
        panel_rep = pn.evaluate("""() => {
            const panelEl = document.querySelector('[data-testid="biyoo-qa-panel"]');
            const p = panelEl.getBoundingClientRect();
            const hdrEl = document.querySelector('[data-testid="biyoo-qa-header"]');
            const hdrBtns = ['biyoo-qa-quiet-toggle', 'biyoo-qa-reset-position', 'biyoo-qa-close'].map(id => {
                const el = document.querySelector(`[data-testid="${id}"]`);
                const br = el ? el.getBoundingClientRect() : null;
                return {
                    id,
                    aria: el ? el.getAttribute('aria-label') : null,
                    rect: br ? { left: br.left, right: br.right, top: br.top, bottom: br.bottom, width: br.width, height: br.height } : null,
                };
            });
            const chips = Array.from(document.querySelectorAll('[data-testid="biyoo-qa-chip"], [data-testid^="biyoo-qa-role-"]:not([data-testid="biyoo-qa-role-bar"])'))
                .map(el => ({ text: (el.innerText || '').trim(), rect: el.getBoundingClientRect() }));
            return {
                docSw: document.documentElement.scrollWidth,
                panelSw: panelEl.scrollWidth,
                panelCw: panelEl.clientWidth,
                hdrSw: hdrEl.scrollWidth,
                hdrCw: hdrEl.clientWidth,
                p: { left: p.left, right: p.right, top: p.top, bottom: p.bottom },
                hdrBtns,
                chips,
            };
        }""")
        assert panel_rep["docSw"] == n_vw, f"{n_vw}x{n_vh}: panel docScrollWidth={panel_rep['docSw']} != {n_vw}"
        assert panel_rep["hdrSw"] <= panel_rep["hdrCw"] + 1, f"{n_vw}x{n_vh}: header overflowed {panel_rep['hdrSw']}/{panel_rep['hdrCw']}"
        assert panel_rep["panelSw"] <= panel_rep["panelCw"] + 1, f"{n_vw}x{n_vh}: panel overflowed {panel_rep['panelSw']}/{panel_rep['panelCw']}"
        for hb in panel_rep["hdrBtns"]:
            assert hb["rect"] and hb["rect"]["width"] >= 44 and hb["rect"]["height"] >= 44, (
                f"{n_vw}x{n_vh}: header control {hb['id']} < 44px: {hb}"
            )
            assert hb["rect"]["left"] >= panel_rep["p"]["left"] - 0.5 and hb["rect"]["right"] <= panel_rep["p"]["right"] + 0.5, (
                f"{n_vw}x{n_vh}: header control {hb['id']} outside panel {panel_rep['p']}: {hb['rect']}"
            )
        assert panel_rep["hdrBtns"][0]["aria"] in ("Turn Biyoo off", "Turn Biyoo on")
        assert panel_rep["hdrBtns"][1]["aria"] == "Reset position"
        # Exercise quiet toggle & reset position inside header
        pn.locator('[data-testid="biyoo-qa-quiet-toggle"]').tap()
        assert pn.locator('[data-testid="biyoo-qa-quiet-toggle"]').get_attribute("aria-label") == "Turn Biyoo on"
        pn.locator('[data-testid="biyoo-qa-quiet-toggle"]').tap()
        assert pn.locator('[data-testid="biyoo-qa-quiet-toggle"]').get_attribute("aria-label") == "Turn Biyoo off"
        pn.locator('[data-testid="biyoo-qa-reset-position"]').tap()
        pn.wait_for_timeout(150)
        assert pn.locator('[data-testid="global-biyoo-container"]').get_attribute("data-biyoo-positioned") == "false"

        for ch in panel_rep["chips"]:
            assert ch["rect"]["left"] >= panel_rep["p"]["left"] - 0.5 and ch["rect"]["right"] <= panel_rep["p"]["right"] + 0.5, (
                f"{n_vw}x{n_vh}: chip {ch} outside panel {panel_rep['p']}"
            )
        print(f"[narrow-mobile-{n_vw}x{n_vh}] docSw={n_vw} 5-drag zero-overlap + 3s-bubble + header-44px -> OK", flush=True)
        ctx_n.close()

    browser.close()
    assert not errors, f"Page errors: {errors}"

print("ALL DISCOVERABILITY, OVERLAP, PEEK, POINTING, SOUND & EASTER EGG ASSERTIONS PASSED!", flush=True)
