import os
import sys
import math
import tempfile
from playwright.sync_api import sync_playwright

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("BIYOO_BASE_URL", "http://localhost:3098")
OUT_DIR = os.environ.get("BIYOO_OUT_DIR", os.path.join(tempfile.gettempdir(), "biyoo-verify-screenshots"))
os.makedirs(OUT_DIR, exist_ok=True)


def advance(page, ms: int):
    if ms > 600:
        page.clock.fast_forward(ms - 300)
        page.clock.run_for(300)
    else:
        page.clock.run_for(ms)


def log(results, msg):
    results.append(msg)
    print(msg, flush=True)


def run():
    results = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # =====================================================================
        # 1. DESKTOP 1280x800
        # =====================================================================
        context = browser.new_context(viewport={"width": 1280, "height": 800}, has_touch=False)
        page = context.new_page()
        page.clock.install()
        page.goto(BASE_URL, wait_until="domcontentloaded")
        advance(page, 1200)
        page.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)

        for sec_id in ["edge-cloud", "ratify", "iac-verifier", "readers-record", "contact"]:
            for _ in range(30):
                if page.locator(f"#{sec_id}").count() > 0:
                    break
                page.clock.run_for(150)

        # 1. IDLE state
        idle_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        idle_expr = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-expression")
        log(results, f"Desktop initial state={idle_state}, expr={idle_expr}")
        page.screenshot(path=os.path.join(OUT_DIR, "1280_idle.png"))

        # Eye-follow (max 4px, eased, desktop pointer)
        page.mouse.move(250, 200)
        page.clock.run_for(500)
        eye_vals = page.evaluate("""() => {
            const el = document.querySelector('[data-testid="biyoo-live-puppet"]');
            return {
                x: el ? el.style.getPropertyValue('--biyoo-eye-x') : '',
                y: el ? el.style.getPropertyValue('--biyoo-eye-y') : ''
            };
        }""")
        ex = float(eye_vals["x"].replace("px", "") or "0")
        ey = float(eye_vals["y"].replace("px", "") or "0")
        dist = math.hypot(ex, ey)
        log(results, f"Desktop eye-follow: x={ex}px, y={ey}px, hypot={dist:.2f}px (<=4.05 and >0.5: {dist <= 4.05 and dist > 0.5})")

        # 2. THINKING state via IntersectionObserver (#ratify)
        page.evaluate("document.getElementById('ratify')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        page.clock.run_for(400)
        thinking_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        thinking_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop #ratify state={thinking_state}, bubble={thinking_bubble!r}")
        page.screenshot(path=os.path.join(OUT_DIR, "1280_thinking.png"))

        # 8s cooldown check (#iac-verifier within 8s -> state changes to curious, no new bubble)
        advance(page, 1000)
        page.evaluate("document.getElementById('iac-verifier')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        page.clock.run_for(400)
        curious_sec_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        bubble_count = page.locator('[data-testid="biyoo-speech-bubble"]').count()
        log(results, f"Desktop #iac-verifier (<8s) state={curious_sec_state}, bubble_count={bubble_count}")

        # Skills (#readers-record) IntersectionObserver check
        advance(page, 8500)
        page.evaluate("document.getElementById('readers-record')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        page.clock.run_for(400)
        skills_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        skills_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop #readers-record state={skills_state}, bubble={skills_bubble!r}")

        # 3. HAPPY state via IntersectionObserver (#edge-cloud) after 8s cooldown
        advance(page, 8500)
        page.evaluate("document.getElementById('edge-cloud')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        page.clock.run_for(400)
        happy_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        happy_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop #edge-cloud (>8s) state={happy_state}, bubble={happy_bubble!r}")
        page.screenshot(path=os.path.join(OUT_DIR, "1280_happy.png"))

        # 4. SURPRISED state via Scroll-to-Bottom (4th unprompted -> state updates, bubble capped at 3)
        advance(page, 8500)
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.clock.run_for(300)
        surprised_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        surprised_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        cap_count = page.locator('[data-testid="global-biyoo-container"]').get_attribute("data-biyoo-unprompted-count")
        log(results, f"Desktop scroll-to-bottom state={surprised_state}, bubble={surprised_bubble!r}, unprompted_cap={cap_count}")
        assert surprised_state == "surprised" and surprised_bubble is None and cap_count == "3"
        page.screenshot(path=os.path.join(OUT_DIR, "1280_surprised.png"))

        # Return-to-top (5th unprompted before Biyoo interaction -> still capped at 3)
        advance(page, 8500)
        page.evaluate("window.scrollTo(0, 0)")
        page.clock.run_for(300)
        top_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        top_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop return-to-top state={top_state}, bubble={top_bubble!r}")
        assert top_state == "happy" and top_bubble is None

        # Click reaction on Biyoo + verify BiyooQaModal opens and answers
        advance(page, 8500)
        pre_click_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        page.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
        page.clock.run_for(500)
        click_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        click_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        qa_visible = page.locator('[data-testid="biyoo-qa-panel"]').is_visible()
        log(results, f"Desktop pre_click={pre_click_state}, click state={click_state}, bubble={click_bubble!r}, qa_modal_open={qa_visible}")
        if qa_visible:
            page.locator('[data-testid="biyoo-qa-input"]').fill("What is Ratify?")
            page.locator('[data-testid="biyoo-qa-input"]').press("Enter")
            page.clock.run_for(300)
            qa_ans_visible = page.locator('[data-testid="biyoo-qa-answer"]').is_visible()
            qa_expr = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
            log(results, f"Desktop qa_answer_visible={qa_ans_visible}, qa_post_ask_state={qa_expr}")
        page.keyboard.press("Escape")
        page.clock.run_for(400)
        qa_closed = page.locator('[data-testid="biyoo-qa-panel"]').count() == 0
        log(results, f"Desktop qa_closed_on_escape={qa_closed}")

        # 5. Idle ladder: 20s -> curious, 45s -> sleepy, 90s -> sleeping, input -> surprised
        advance(page, 21000)
        idle_20_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        idle_20_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop idle 20s state={idle_20_state}, bubble={idle_20_bubble!r}")
        page.screenshot(path=os.path.join(OUT_DIR, "1280_curious.png"))

        advance(page, 25000)  # ~46s
        idle_45_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        idle_45_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop idle 45s state={idle_45_state}, bubble={idle_45_bubble!r}")
        page.screenshot(path=os.path.join(OUT_DIR, "1280_sleepy.png"))

        advance(page, 46000)  # ~92s
        idle_90_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        zzz_count = page.locator('[data-testid="biyoo-zzz-group"]').count()
        log(results, f"Desktop idle 90s state={idle_90_state}, zzz_count={zzz_count}")
        page.screenshot(path=os.path.join(OUT_DIR, "1280_sleeping.png"))

        # Wake on input -> surprised
        page.keyboard.press("Space")
        page.clock.run_for(200)
        wake_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        wake_bubble = page.locator('[data-testid="biyoo-speech-bubble"]').inner_text() if page.locator('[data-testid="biyoo-speech-bubble"]').count() > 0 else None
        log(results, f"Desktop wake input state={wake_state}, bubble={wake_bubble!r}")

        # document.hidden pauses animations
        page.evaluate("""() => {
            Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
        page.clock.run_for(200)
        paused_play_state = page.evaluate("""() => {
            const g = document.querySelector('[data-testid="biyoo-breathing-group"]');
            return g ? getComputedStyle(g).animationPlayState : '';
        }""")
        log(results, f"Desktop document.hidden breathing animationPlayState={paused_play_state}")
        page.evaluate("""() => {
            Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
            document.dispatchEvent(new Event('visibilitychange'));
        }""")

        # prefers-reduced-motion: no eye-follow, no breathing, keep expression changes
        page.emulate_media(reduced_motion="reduce")
        page.clock.run_for(300)
        page.mouse.move(100, 100)
        page.clock.run_for(400)
        rm_check = page.evaluate("""() => {
            const p = document.querySelector('[data-testid="biyoo-live-puppet"]');
            const g = document.querySelector('[data-testid="biyoo-breathing-group"]');
            return {
                eyeX: p ? p.style.getPropertyValue('--biyoo-eye-x') : '',
                eyeY: p ? p.style.getPropertyValue('--biyoo-eye-y') : '',
                breatheAnim: g ? g.style.animation : ''
            };
        }""")
        advance(page, 2000)
        page.evaluate("document.getElementById('ratify')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        page.clock.run_for(400)
        rm_expr_state = page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Desktop reduced-motion eye=({rm_check['eyeX']},{rm_check['eyeY']}), breathe={rm_check['breatheAnim']!r}, expr_state={rm_expr_state}")

        context.close()

        # =====================================================================
        # 2. MOBILE 375x812 (Touch)
        # =====================================================================
        m_ctx = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
        m_page = m_ctx.new_page()
        m_page.clock.install()
        m_page.goto(BASE_URL, wait_until="domcontentloaded")
        advance(m_page, 1200)
        m_page.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)

        for sec_id in ["edge-cloud", "ratify", "iac-verifier", "readers-record", "contact"]:
            for _ in range(30):
                if m_page.locator(f"#{sec_id}").count() > 0:
                    break
                m_page.clock.run_for(150)

        m_page.touchscreen.tap(100, 150)
        m_page.clock.run_for(400)
        m_eye = m_page.evaluate("""() => {
            const el = document.querySelector('[data-testid="biyoo-live-puppet"]');
            return {
                x: el ? el.style.getPropertyValue('--biyoo-eye-x') : '',
                y: el ? el.style.getPropertyValue('--biyoo-eye-y') : ''
            };
        }""")
        log(results, f"Mobile touch eye-follow off: x={m_eye['x']}, y={m_eye['y']}")

        # 375 idle
        m_idle = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile idle state={m_idle}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_idle.png"))

        # 375 thinking (#ratify)
        m_page.evaluate("document.getElementById('ratify')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        m_page.clock.run_for(400)
        m_thinking = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile thinking state={m_thinking}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_thinking.png"))

        # 375 happy (#edge-cloud)
        advance(m_page, 8500)
        m_page.evaluate("document.getElementById('edge-cloud')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
        m_page.clock.run_for(400)
        m_happy = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile happy state={m_happy}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_happy.png"))

        # 375 surprised (scroll to bottom)
        advance(m_page, 8500)
        m_page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        m_page.clock.run_for(300)
        m_surprised = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile surprised state={m_surprised}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_surprised.png"))

        # 375 curious (20s idle)
        advance(m_page, 21000)
        m_curious = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile curious state={m_curious}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_curious.png"))

        # 375 sleepy (45s idle)
        advance(m_page, 25000)
        m_sleepy = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile sleepy state={m_sleepy}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_sleepy.png"))

        # 375 sleeping (90s idle)
        advance(m_page, 46000)
        m_sleeping = m_page.locator('[data-testid="biyoo-live-puppet"]').get_attribute("data-biyoo-state")
        log(results, f"Mobile sleeping state={m_sleeping}")
        m_page.screenshot(path=os.path.join(OUT_DIR, "375_sleeping.png"))

        m_ctx.close()
        browser.close()


if __name__ == "__main__":
    run()
