"""Interaction checks for the homepage. Usage: python qa/interact.py [base_url]
Each check prints PASS/FAIL; evidence screenshots go to qa/shots/interact/. Exit 1 on any FAIL.
"""
import sys, pathlib
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4510/"
OUT = pathlib.Path("qa/shots/interact"); OUT.mkdir(parents=True, exist_ok=True)
results = []

def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail and not cond else ""))

with sync_playwright() as p:
    b = p.chromium.launch()

    # --- Preloader: mid-animation frames, then hidden ---
    for label, vp in (("desktop", (1440, 900)), ("mobile", (390, 844))):
        ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]})
        pg = ctx.new_page()
        pg.goto(BASE, wait_until="commit")
        pg.wait_for_timeout(700); pg.screenshot(path=str(OUT / f"preloader-{label}-0.7s.png"))
        pg.wait_for_timeout(600); pg.screenshot(path=str(OUT / f"preloader-{label}-1.3s.png"))
        pg.wait_for_timeout(1700)
        check(f"preloader hidden after load ({label})", not pg.evaluate("document.documentElement.classList.contains('is-preloading')"))
        box = pg.evaluate("(() => { const r = document.querySelector('.preloader__mark')?.getBoundingClientRect(); return r ? r.width : 0 })()")
        check(f"preloader mark not rendered after exit ({label})", box == 0, box)
        pg.screenshot(path=str(OUT / f"hero-{label}.png"))
        ctx.close()

    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(2600)
    check("preloader skipped on repeat visit in same session", pg.evaluate("sessionStorage.getItem('dpsm-preloader')") == "1")

    # --- Reference masthead, slideshow dots, pause and question sets ---
    check("reference masthead is solid white", pg.evaluate("getComputedStyle(document.querySelector('.masthead')).backgroundColor") == "rgb(255, 255, 255)")
    pg.locator(".hero__dots button").nth(2).click(); pg.wait_for_timeout(1200)
    check("hero dot shows its slide and its questions", pg.evaluate("[document.querySelector('[data-hero-slider]').swiper.realIndex, document.querySelectorAll('.hero__questions.is-active').length, document.querySelector('[data-hero-notes=\"2\"]').classList.contains('is-active')]") == [2, 1, True])
    check("hero pause button hidden until keyboard focus", pg.locator("[data-hero-pause]").bounding_box()["width"] <= 12)
    pg.locator("[data-hero-pause]").focus(); pg.keyboard.press("Enter"); pg.evaluate("document.activeElement.blur()")
    check("hero pause button stops the slideshow", pg.evaluate("document.querySelector('[data-hero-slider]').swiper.autoplay.running") is False and pg.locator("[data-hero-pause]").get_attribute("aria-pressed") == "true")
    pg.locator("[data-hero-pause]").focus(); pg.keyboard.press("Enter"); pg.evaluate("document.activeElement.blur()"); pg.mouse.move(5, 5)

    # --- Desktop dropdown via keyboard ---
    t = pg.locator('[aria-controls="sub-learning"]')
    t.focus(); pg.keyboard.press("Enter")
    check("dropdown opens with Enter", t.get_attribute("aria-expanded") == "true" and pg.locator("#sub-learning").is_visible())
    pg.screenshot(path=str(OUT / "dropdown.png"), clip={"x": 0, "y": 0, "width": 1440, "height": 420})
    pg.keyboard.press("Escape")
    check("dropdown closes with Escape and returns focus", t.get_attribute("aria-expanded") == "false" and pg.evaluate("document.activeElement.getAttribute('aria-controls')") == "sub-learning")

    # --- Stage expander ---
    btn = pg.locator('[aria-controls="stage-middle-more"]')
    btn.scroll_into_view_if_needed(); btn.click()
    check("stage expander opens panel", btn.get_attribute("aria-expanded") == "true" and pg.locator("#stage-middle-more").is_visible())
    pg.wait_for_timeout(600)
    pg.locator("#learning").screenshot(path=str(OUT / "learning-expanded.png"))
    btn.click()
    check("stage expander closes panel", not pg.locator("#stage-middle-more").is_visible())

    # --- Experience chapter environment ---
    pg.locator('[data-chapter-link="move"]').click(); pg.wait_for_timeout(1200)
    check("chapter selection follows the selected anchor", pg.evaluate("document.querySelector('.experience').dataset.chapter") == "move")
    check("chapter index marks current step", pg.locator('[data-chapter-link="move"]').get_attribute("aria-current") == "step")
    pg.screenshot(path=str(OUT / "experience-move.png"))

    # --- FAQ accordion: one open at a time, hash link opens item ---
    pg.locator('a[href="#faq-fees"]').first.click(); pg.wait_for_timeout(1800)  # let the smooth glide finish: it moves focus to the target when it lands
    check("essentials link opens matching FAQ", pg.locator("#faq-a4").is_visible())
    pg.locator('[aria-controls="faq-a1"]').click()
    check("accordion keeps one item open", pg.locator("#faq-a1").is_visible() and not pg.locator("#faq-a4").is_visible())

    # --- Form validation ---
    form = pg.locator("[data-enquiry-form]")
    form.locator('button[type="submit"]').click()
    check("empty submit shows errors", pg.locator("#f-name-error").is_visible() and pg.locator("#f-email-error").is_visible())
    check("focus moves to first invalid field", pg.evaluate("document.activeElement.id") == "f-name", pg.evaluate("document.activeElement.id"))
    check("aria-invalid set", pg.locator("#f-email").get_attribute("aria-invalid") == "true")
    pg.locator(".enquiry").screenshot(path=str(OUT / "form-errors.png"))
    pg.fill("#f-name", "Aisha Rahman"); pg.fill("#f-email", "aisha@example.com"); pg.fill("#f-phone", "5512 3456")
    pg.select_option("#f-grade", "Primary Years"); pg.select_option("#f-year", index=1)
    form.locator('button[type="submit"]').click(); pg.wait_for_timeout(300)
    status = pg.locator(".enquiry__status")
    check("valid submit shows demo status (not sent)", status.is_visible() and "not been sent" in status.inner_text())
    check("errors cleared after valid submit", not pg.locator("#f-name-error").is_visible())
    pg.locator(".enquiry").screenshot(path=str(OUT / "form-success.png"))
    pg.locator('[data-contact-pref="visit"]').click(); pg.wait_for_timeout(300)
    check("campus visit CTA preselects contact method", pg.locator('input[value="visit"]').is_checked())

    # --- Lightbox ---
    first = pg.locator(".gallery__open").first
    first.scroll_into_view_if_needed(); first.click(); pg.wait_for_timeout(400)
    dlg = pg.locator("[data-lightbox]")
    check("lightbox opens as modal", pg.evaluate("document.querySelector('[data-lightbox]').open"))
    cap1 = pg.locator(".lightbox__caption").inner_text()
    pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(200)
    check("arrow key moves to next photo", pg.locator(".lightbox__caption").inner_text() != cap1 and "2 of" in pg.locator(".lightbox__caption").inner_text())
    pg.screenshot(path=str(OUT / "lightbox.png"))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    check("Escape closes lightbox and restores focus", not pg.evaluate("document.querySelector('[data-lightbox]').open") and pg.evaluate("document.activeElement.classList.contains('gallery__open')"))
    check("scroll lock released", not pg.evaluate("document.documentElement.classList.contains('is-locked')"))

    # --- Header hides on scroll down, returns on scroll up ---
    pg.evaluate("document.activeElement.blur(); scrollTo(0, 0)"); pg.wait_for_timeout(300)
    pg.mouse.move(700, 600); pg.mouse.wheel(0, 1600); pg.wait_for_timeout(700)
    check("header hides when scrolling down", "is-hidden" in (pg.locator("[data-header]").get_attribute("class") or ""))
    pg.mouse.wheel(0, -300); pg.wait_for_timeout(700)
    check("header returns when scrolling up", "is-hidden" not in (pg.locator("[data-header]").get_attribute("class") or ""))
    top = pg.evaluate("document.querySelector('.masthead').getBoundingClientRect().top")
    check("masthead visible at top of viewport after scroll up", abs(top) < 2, top)

    # --- Keyboard: skip link and visible focus ---
    pg.goto("about:blank"); pg.goto(BASE); pg.wait_for_timeout(800)
    pg.keyboard.press("Tab")
    check("skip link is first focus stop", pg.evaluate("document.activeElement.classList.contains('skip-link')"))
    check("no page errors on desktop run", not errors, errors)
    ctx.close()

    # --- Mobile drawer ---
    ctx = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
    pg = ctx.new_page(); pg.goto(BASE); pg.wait_for_timeout(2600)
    tog = pg.locator("[data-menu-toggle]")
    tog.click(); pg.wait_for_timeout(400)
    check("mobile menu opens", tog.get_attribute("aria-expanded") == "true" and pg.locator("#primary-nav").is_visible())
    pg.locator('[aria-controls="sub-admissions"]').click()
    check("mobile submenu expands", pg.locator("#sub-admissions").is_visible())
    pg.screenshot(path=str(OUT / "mobile-menu.png"))
    pg.keyboard.press("Escape"); pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    check("mobile menu closes with Escape", tog.get_attribute("aria-expanded") == "false")
    pg.evaluate("scrollTo(0, 1600)"); pg.wait_for_timeout(600)
    check("mobile sticky CTA appears after hero", "is-visible" in (pg.locator("[data-mobile-cta]").get_attribute("class") or ""))
    ctx.close()

    # --- Reduced motion: no preloader, content visible without animation ---
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    pg = ctx.new_page(); pg.goto(BASE); pg.wait_for_timeout(600)
    check("reduced motion: preloader never shown", not pg.evaluate("document.documentElement.classList.contains('is-preloading')"))
    pg.evaluate("document.querySelector('.pillars').scrollIntoView()"); pg.wait_for_timeout(300)
    op = pg.evaluate("getComputedStyle(document.querySelector('.pillar')).opacity")
    check("reduced motion: content fully visible", op == "1", op)
    check("reduced motion: hero slideshow starts paused", pg.locator("[data-hero-pause]").get_attribute("aria-pressed") == "true")
    ctx.close()

    # --- No JavaScript: content visible, preloader absent ---
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, java_script_enabled=False)
    pg = ctx.new_page(); pg.goto(BASE); pg.wait_for_timeout(500)
    check("no-JS: preloader not displayed", pg.evaluate("1") if False else not pg.locator(".preloader").is_visible())
    check("no-JS: hero title visible", pg.locator("#hero-title").is_visible())
    check("no-JS: only the first hero photo shows", pg.locator(".hero__slide").first.is_visible() and not pg.locator(".hero__slide").nth(1).is_visible())
    pg.screenshot(path=str(OUT / "no-js.png"), full_page=False)
    ctx.close()
    b.close()

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
