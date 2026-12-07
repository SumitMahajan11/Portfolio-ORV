import os
import sys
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


def get_state_and_bubble(page):
    p = page.locator('[data-testid="biyoo-live-puppet"]')
    state = p.get_attribute("data-biyoo-state")
    b = page.locator('[data-testid="biyoo-speech-bubble"]')
    bubble = b.inner_text().replace("\n✕", "").strip() if b.count() > 0 else None
    return state, bubble


def test_late_night(browser, width, height, is_mobile, screenshot_name):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=is_mobile, is_mobile=is_mobile)
    page = ctx.new_page()
    page.clock.install(time="2026-12-06T14:00:00")
    page.add_init_script("sessionStorage.setItem('biyoo_fake_hour', '2');")
    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)
    advance(page, 800)
    state, bubble = get_state_and_bubble(page)
    print(f"[{width}px] late_night (biyoo_fake_hour=2): state={state}, bubble={bubble!r}", flush=True)
    assert state == "sleepy", f"Expected sleepy, got {state}"
    assert bubble, "Expected lateNight bubble"
    page.screenshot(path=os.path.join(OUT_DIR, screenshot_name))
    ctx.close()

    if width == 1280:
        # Also verify visitor's own clock (02:15) without biyoo_fake_hour override
        ctx2 = browser.new_context(viewport={"width": width, "height": height})
        page2 = ctx2.new_page()
        page2.clock.install(time="2026-12-06T02:15:00")
        page2.goto(BASE_URL, wait_until="domcontentloaded")
        page2.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)
        advance(page2, 800)
        s2, b2 = get_state_and_bubble(page2)
        print(f"[{width}px] late_night (clock 02:15): state={s2}, bubble={b2!r}", flush=True)
        assert s2 == "sleepy" and b2
        ctx2.close()


def test_return_visitor(browser, width, height, is_mobile, screenshot_name):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=is_mobile, is_mobile=is_mobile)
    page = ctx.new_page()
    page.clock.install(time="2026-12-06T14:00:00")
    page.add_init_script("localStorage.setItem('biyoo_visit_count', '1');")
    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)
    advance(page, 800)
    state, bubble = get_state_and_bubble(page)
    count_after = page.evaluate("localStorage.getItem('biyoo_visit_count')")
    print(f"[{width}px] return_visitor (visit_count={count_after}): state={state}, bubble={bubble!r}", flush=True)
    assert count_after == "2"
    assert state == "happy", f"Expected happy, got {state}"
    assert bubble, "Expected returnVisitor bubble"
    page.screenshot(path=os.path.join(OUT_DIR, screenshot_name))
    ctx.close()


def test_fast_scroll(browser, width, height, is_mobile, screenshot_name):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=is_mobile, is_mobile=is_mobile)
    page = ctx.new_page()
    page.clock.install(time="2026-12-06T14:00:00")
    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)
    advance(page, 1200)
    for sec_id in ["edge-cloud", "ratify", "iac-verifier", "readers-record", "contact"]:
        for _ in range(30):
            if page.locator(f"#{sec_id}").count() > 0:
                break
            page.clock.run_for(150)

    # Clear hero 6s onboarding cooldown (6s + 8s = 14s < 20s) and trigger sustained >3000px/s scroll for >400ms
    advance(page, 15000)
    for _ in range(14):
        page.evaluate("window.scrollBy(0, 220)")
        page.clock.run_for(40)  # 5500px/s over 560ms

    state, bubble = get_state_and_bubble(page)
    print(f"[{width}px] fast_scroll: state={state}, bubble={bubble!r}", flush=True)
    assert state == "thinking", f"Expected thinking, got {state}"
    assert bubble in (
        "Whoa — slow down, the story isn't running away!",
        "Scrolling past whole chapters at light speed?!",
        "Careful, reader — you'll blur the footnotes!",
    ), f"Expected fastScroll bubble, got {bubble!r}"
    page.screenshot(path=os.path.join(OUT_DIR, screenshot_name))
    ctx.close()


def test_linger_cursor_and_tab_away(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, has_touch=False)
    page = ctx.new_page()
    page.clock.install(time="2026-12-06T14:00:00")
    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.wait_for_selector('[data-testid="biyoo-live-puppet"]', timeout=15000)
    advance(page, 1200)
    for sec_id in ["edge-cloud", "ratify", "iac-verifier", "readers-record", "contact"]:
        for _ in range(30):
            if page.locator(f"#{sec_id}").count() > 0:
                break
            page.clock.run_for(150)

    # 1. Linger on [data-biyoo-linger] (#ratify) for 10s without scrolling
    page.evaluate("document.getElementById('ratify')?.scrollIntoView({ behavior: 'instant', block: 'center' })")
    page.clock.run_for(300)
    advance(page, 10500)  # >10s linger and >8s cooldown since section enter
    l_state, l_bubble = get_state_and_bubble(page)
    print(f"[1280px] linger ([data-biyoo-linger] 10s): state={l_state}, bubble={l_bubble!r}", flush=True)
    assert l_state == "curious", f"Expected curious on linger, got {l_state}"
    assert l_bubble, "Expected linger bubble"

    # 2. Return-to-top uses 3rd unprompted slot; then Cursor-still pointing on [data-biyoo-point] (4th unprompted -> capped at 3)
    advance(page, 8500)
    page.evaluate("window.scrollTo(0, 0)")
    page.clock.run_for(200)
    advance(page, 8500)
    target = page.locator('a[data-biyoo-point][href="#scenario-select"]').nth(1)
    target.scroll_into_view_if_needed()
    box = target.bounding_box()
    assert box is not None
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    advance(page, 2800)  # >2.5s cursor still
    c_state, c_bubble = get_state_and_bubble(page)
    arm_transform = page.locator('[data-testid="biyoo-arm-l-group"]').evaluate("el => el.style.transform")
    cap_before = page.locator('[data-testid="global-biyoo-container"]').get_attribute("data-biyoo-unprompted-count")
    print(f"[1280px] cursor_still_capped (before interaction): state={c_state}, arm_l_transform={arm_transform!r}, bubble={c_bubble!r}, cap={cap_before}", flush=True)
    assert c_state == "curious", f"Expected curious on cursor-still, got {c_state}"
    assert "rotate(68deg)" in arm_transform, f"Expected left arm raised, got {arm_transform!r}"
    assert c_bubble is None and cap_before == "3", f"Expected 4th unprompted bubble capped at 3, got {c_bubble!r}"

    # Interact with Biyoo (click + Escape) -> unprompted cap lifts; post-interaction bubbles work unlimited
    page.locator('[data-testid="biyoo-silhouette-hitbox"]').click(force=True)
    page.clock.run_for(200)
    page.keyboard.press("Escape")
    page.clock.run_for(200)
    advance(page, 8500)
    page.mouse.move(20, 20)
    page.clock.run_for(100)
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    advance(page, 2800)
    c2_state, c2_bubble = get_state_and_bubble(page)
    print(f"[1280px] cursor_still (after interaction): state={c2_state}, bubble={c2_bubble!r}", flush=True)
    assert c2_state == "curious" and c2_bubble, f"Expected cursorStill bubble after Biyoo interaction, got {c2_bubble!r}"

    # 3. Tab-away ("Biyoo misses you" title, curious/paused while hidden, restored + happy on return)
    page.mouse.move(20, 20)
    page.mouse.move(30, 20)
    advance(page, 8500)
    orig_title = page.title()
    page.evaluate("""() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    advance(page, 3300)
    away_title = page.title()
    away_state, _ = get_state_and_bubble(page)
    away_paused = page.evaluate("""() => {
        const g = document.querySelector('[data-testid="biyoo-breathing-group"]');
        return g ? getComputedStyle(g).animationPlayState : '';
    }""")
    print(f"[1280px] tab_away (>3s hidden): title={away_title!r}, state={away_state}, breathing_play={away_paused}", flush=True)
    assert away_title == "Biyoo misses you"
    assert away_state == "curious"
    assert away_paused == "paused"

    page.evaluate("""() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.clock.run_for(300)
    ret_title = page.title()
    ret_state, ret_bubble = get_state_and_bubble(page)
    print(f"[1280px] tab_return: title={ret_title!r} (matches orig {orig_title!r}: {ret_title == orig_title}), state={ret_state}, bubble={ret_bubble!r}", flush=True)
    assert ret_title == orig_title
    assert ret_state == "happy"
    assert ret_bubble, "Expected tabReturn bubble"
    ctx.close()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        test_late_night(browser, 1280, 800, False, "1280_late_night.png")
        test_late_night(browser, 375, 812, True, "375_late_night.png")
        test_return_visitor(browser, 1280, 800, False, "1280_return_visitor.png")
        test_return_visitor(browser, 375, 812, True, "375_return_visitor.png")
        test_fast_scroll(browser, 1280, 800, False, "1280_fast_scroll.png")
        test_fast_scroll(browser, 375, 812, True, "375_fast_scroll.png")
        test_linger_cursor_and_tab_away(browser)
        browser.close()


if __name__ == "__main__":
    main()
