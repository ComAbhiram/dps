"""Checks for homepage theme 2 and the Theme Switch. Usage: python qa/theme2.py [base_url]
Same content and anchors as theme 1, working shared components, no overflow. Exit 1 on any FAIL.
"""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4510/"
fails = 0

def check(name, cond, detail=""):
    global fails
    fails += not cond
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if not cond else ""))

HEADINGS = "[...document.querySelectorAll('main h1, main h2, .field label, .accordion button, .gallery__open img')].map(e => (e.innerText || e.alt).replace(/\\s+/g, ' ').trim())"
BROKEN = "[...document.querySelectorAll('a[href^=\"#\"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1)))"

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append(m.text) if m.type in ("error", "warning") else None)
    pg.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)

    pg.goto(BASE); pg.wait_for_timeout(2600)
    first = pg.evaluate(HEADINGS)
    pg.locator("[data-theme-switch]").click(); pg.wait_for_load_state(); pg.wait_for_timeout(1500)
    check("Theme Switch opens theme 2", pg.url.endswith("home-2.html"), pg.url)
    second = pg.evaluate(HEADINGS)
    check("theme 2 keeps the theme 1 headings, form, FAQ and gallery", first == second, set(first) ^ set(second))
    check("every in-page link has a target", not pg.evaluate(BROKEN), pg.evaluate(BROKEN))

    # The growing-up scene: each stage link rests on its stage, and only that stage shows
    for i, key in enumerate(("early", "primary", "middle", "senior")):
        pg.evaluate(f"document.querySelector('.t2-grow__ruler a[href=\"#stage-{key}\"]').click()"); pg.wait_for_timeout(1700)
        shown = pg.evaluate("[...document.querySelectorAll('.t2-age__text')].map(e => +getComputedStyle(e).opacity > .9)")
        check(f"stage link lands on {key}", shown == [n == i for n in range(4)], shown)
        t = pg.locator(f'[aria-controls="stage-{key}-more"]'); t.click(); pg.wait_for_timeout(200)
        box = pg.locator(f"#stage-{key}-more").bounding_box()
        check(f"{key} expander opens inside the screen", box and box["y"] + box["height"] <= 900, box); t.click()
    # Parallax: planes at different depths travel different distances over the same scroll
    pos = "['.t2-prop--cloud', '.t2-prop--hill', '.t2-prop--grass'].map(q => new DOMMatrix(document.querySelector(q).style.transform).e)"
    scene = "(p => { const g = document.querySelector('[data-grow]'); scrollTo({top: g.getBoundingClientRect().top + scrollY + (g.offsetHeight - innerHeight) * p, behavior: 'instant'}) })"
    pg.evaluate(scene + "(0.3)"); pg.wait_for_timeout(500); a = pg.evaluate(pos)
    pg.evaluate(scene + "(0.34)"); pg.wait_for_timeout(500); z = pg.evaluate(pos)
    cloud, hill, grass = (x - y for x, y in zip(a, z))
    check("parallax: clouds slower than hills, hills slower than the ground", 0 < cloud < hill < grass, (cloud, hill, grass))

    pg.locator('[aria-controls="stage-early-more"]').focus(); pg.wait_for_timeout(600)
    check("focusing a faded stage brings it back", pg.evaluate("+getComputedStyle(document.querySelector('.t2-age--early .t2-age__text')).opacity > .9"))

    playing = "(v => !!v.src && !v.paused && !v.ended)(document.querySelector('[data-film] video'))"
    check("film is not fetched before it is near", pg.evaluate("!document.querySelector('[data-film] video').src") or pg.evaluate("scrollY > 0"))
    pg.locator("[data-film]").scroll_into_view_if_needed(); pg.wait_for_timeout(1500)
    check("film plays on screen", pg.evaluate(playing))
    pg.evaluate("document.querySelector('[data-film] [data-motion]').click()"); pg.wait_for_timeout(200)
    check("Pause motion stops the film and the loops", not pg.evaluate(playing) and pg.evaluate("getComputedStyle(document.querySelector('.t2-ribbon p')).animationPlayState") == "paused")
    pg.evaluate("document.querySelector('[data-film] [data-motion]').click()"); pg.wait_for_timeout(300)
    check("Play motion starts it again", pg.evaluate(playing))

    deep = b.new_page(viewport={"width": 1440, "height": 900})
    for key in ("stage-senior", "school-life", "enquire"):
        deep.goto("about:blank"); deep.goto(BASE + "home-2.html#" + key); deep.wait_for_timeout(1800)
        top = deep.evaluate(f"document.getElementById('{key}').getBoundingClientRect().top")
        check(f"address ending #{key} lands on it", abs(top) < 250, top)
    deep.close()

    pg.locator('[aria-controls="chapter-move-more"]').focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
    check("day panel opens by keyboard, alone", pg.evaluate("[...document.querySelectorAll('.t2-panel button')].map(b => b.ariaExpanded).join()") == "false,false,true,false")
    cut = pg.evaluate("[...document.querySelectorAll('.t2-panel')].filter(p => { const r = document.createRange(); r.selectNodeContents(p.querySelector('button')); return r.getBoundingClientRect().right > p.getBoundingClientRect().right - 8 }).map(p => p.id)")
    check("day panel titles are not cut", not cut, cut)

    for pref in ("phone", "whatsapp", "email", "visit"):
        pg.locator(f'.t2-dock [data-contact-pref="{pref}"]').click(); pg.wait_for_timeout(1300)
        check(f"side dock: {pref} opens the form with it chosen", pg.locator(f'input[value="{pref}"]').is_checked() and pg.evaluate("Math.abs(document.querySelector('#enquire').getBoundingClientRect().top) < 400"))
    pg.locator('.t2-checklist a[href="#faq-fees"]').click(); pg.wait_for_timeout(1500)
    check("essentials link opens its FAQ", pg.locator("#faq-a4").is_visible())
    pg.locator('[data-enquiry-form] button[type="submit"]').click()
    check("empty form shows errors", pg.locator("#f-name-error").is_visible())
    pg.locator('.t2-visit [data-contact-pref="visit"]').click(); pg.wait_for_timeout(300)
    check("campus visit button preselects the contact method", pg.locator('input[value="visit"]').is_checked())
    g = pg.locator(".gallery__open").first; g.scroll_into_view_if_needed(); pg.wait_for_timeout(900); g.click()
    check("lightbox opens", pg.evaluate("document.querySelector('[data-lightbox]').open"))
    pg.keyboard.press("Escape")
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(900)
    pg.locator("[data-theme-switch]").click(); pg.wait_for_load_state()
    check("Theme Switch returns to theme 1", pg.url.endswith("index.html"), pg.url)
    check("no console, page or network errors", not errors, errors)

    for page_name in ("index.html", "home-2.html"):
        for w in (320, 390, 768, 1024, 1180, 1280, 1440, 1920):
            pg.set_viewport_size({"width": w, "height": 850})
            pg.goto(BASE + page_name, wait_until="domcontentloaded"); pg.wait_for_timeout(200)
            over = pg.evaluate("Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, (m => m.scrollWidth - m.clientWidth)(document.querySelector('.masthead__inner')))")
            check(f"no overflow: {page_name} at {w}px", over <= 0, over)

    pg.set_viewport_size({"width": 390, "height": 844}); pg.goto(BASE + "home-2.html"); pg.wait_for_timeout(500)
    pg.locator("[data-menu-toggle]").click()
    check("Theme Switch is in the mobile menu", pg.locator("[data-theme-switch]").is_visible())
    pg.keyboard.press("Escape"); pg.evaluate("scrollTo(0, 2200)"); pg.wait_for_timeout(700)
    check("mobile sticky CTA appears after the hero", "is-visible" in pg.locator("[data-mobile-cta]").get_attribute("class"))

    pg.evaluate(scene + "(0.25)"); pg.wait_for_timeout(600)
    t = pg.locator('[aria-controls="stage-primary-more"]'); t.click(); pg.wait_for_timeout(300)
    box = pg.locator("#stage-primary-more").bounding_box()
    check("phone: the scene runs and its expander fits above the bar", pg.locator(".t2-grow.is-scene").count() == 1 and box["y"] + box["height"] < 844 - 70, box)
    t.click()
    pg.locator('.t2-bar__link[data-contact-pref="whatsapp"]').click(); pg.wait_for_timeout(1500)
    check("mobile bar: WhatsApp chosen in the form", pg.locator('input[value="whatsapp"]').is_checked())

    ctx = b.new_context(reduced_motion="reduce", viewport={"width": 1440, "height": 900}); pg = ctx.new_page(); pg.goto(BASE + "home-2.html"); pg.wait_for_timeout(900)
    check("reduced motion: four still stages, no pinned scene", pg.locator(".t2-grow.is-scene").count() == 0 and pg.locator(".t2-age__text").last.is_visible())
    pg.locator("[data-film]").scroll_into_view_if_needed(); pg.wait_for_timeout(800)
    check("reduced motion: the film waits for its button", pg.evaluate("document.querySelector('[data-film] video').paused") and pg.locator("[data-film] [data-motion]").inner_text() == "Play motion")

    ctx = b.new_context(java_script_enabled=False); pg = ctx.new_page(); pg.goto(BASE + "home-2.html")
    check("no-JS: hero and learning cards visible", pg.locator("#hero-title").is_visible() and pg.locator(".t2-age--early h3").is_visible())
    b.close()
sys.exit(1 if fails else 0)
