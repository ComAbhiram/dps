"""Smooth-scroll verification (SmoothScroll 2.0.0). Usage: python qa/scroll.py [base_url]
Compares wheel response with the DSU Online reference recorded in the engineering library,
then checks integration, overlays, viewports and zoom levels. Exit 1 on any FAIL.
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4510/"
REF = pathlib.Path("D:/Claude-Engineering/Website-Engineering-System/assets/smooth-scroll/tests/dsu-reference.json")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail != "" else ""))

REC = """(ms) => new Promise((res) => { const out = [], t0 = performance.now();
  (function f(t) { out.push([Math.round(t - t0), Math.round(scrollY * 10) / 10]); if (t - t0 < ms) requestAnimationFrame(f); else res(out); })(performance.now()); })"""

def settle(pg, y):
    # jump through the library API so Lenis' own target is reset too (a native scrollTo mid-glide is overridden)
    pg.evaluate(f"SmoothScroll.scrollTo({y}, {{ immediate: true, force: true }})"); pg.wait_for_timeout(900)

def trial(pg, notches, gap, delta=100):
    settle(pg, 600)
    pg.mouse.move(683, 400)
    pg.evaluate("() => { window.__rec = (" + REC + ")(1600); }")
    for _ in range(notches):
        pg.mouse.wheel(0, delta)
        if gap: pg.wait_for_timeout(gap)
    c = pg.evaluate("window.__rec")
    y0, fin = 600, c[-1][1] - 600
    t = lambda f: next((ms for ms, y in c if y - y0 >= f * fin), None)
    return {"final": fin, "t10": t(.1), "t50": t(.5), "t90": t(.9), "t99": t(.99)}

def fresh(b, **kw):
    ctx = b.new_context(**kw)
    ctx.add_init_script("try { sessionStorage.setItem('dpsm-preloader', '1') } catch (e) {}")  # skip preloader
    return ctx, ctx.new_page()

with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- 1. Wheel response versus DSU Online (same harness: 1366x768, trusted wheel events) ----------
    ref = json.loads(REF.read_text(encoding="utf8"))["trials"] if REF.exists() else []
    ctx, pg = fresh(b, viewport={"width": 1366, "height": 768})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errors.append(m.text))
    pg.goto(BASE); pg.wait_for_timeout(1500)
    info = pg.evaluate("({v: window.SmoothScroll && SmoothScroll.version, active: SmoothScroll.active, lenis: window.lenisVersion, cls: document.documentElement.className, lerp: SmoothScroll.options.lerp, scripts: document.querySelectorAll('script[src*=smoothscroll]').length, gsapSynced: !!(window.gsap && gsap.ticker)})")
    check("SmoothScroll 2.0.0 active (Lenis " + str(info["lenis"]) + ", lerp " + str(info["lerp"]) + ")", info["v"] == "2.0.0" and info["active"] and "lenis" in info["cls"])
    check("smoothscroll loaded exactly once", info["scripts"] == 1, info["scripts"])
    mine = [trial(pg, 1, 0), trial(pg, 3, 40), trial(pg, 5, 100), trial(pg, 20, 16, 8)]
    names = ["1 notch", "3 fast notches", "5 slow notches", "trackpad-like 20 x 8px"]
    for n, m, r in zip(names, mine, ref[:4]):
        print(f"     {n:24} DPS final {m['final']:6} t50 {m['t50']} t90 {m['t90']} t99 {m['t99']}   |  DSU final {r['final']} t50 {r['t50']} t90 {r['t90']} t99 {r['t99']}")
    if ref:
        m, r = mine[0], ref[0]
        check("1-notch distance matches DSU (100px)", abs(m["final"] - r["final"]) <= 2, m["final"])
        check("1-notch glide within 50 ms of DSU at t90", m["t90"] is not None and abs(m["t90"] - r["t90"]) <= 50, f"{m['t90']} vs {r['t90']}")
    # reverse mid-glide
    settle(pg, 1200)
    pg.evaluate("() => { window.__rec = (" + REC + ")(1200); }")
    pg.mouse.wheel(0, 300); pg.wait_for_timeout(80); pg.mouse.wheel(0, -300)
    c = pg.evaluate("window.__rec")
    over = max(y for _, y in c) - 1200
    rev = next((t for t in json.loads(REF.read_text(encoding="utf8"))["trials"] if "reverse" in t["name"]), {"peakOvershoot": 226}) if REF.exists() else {"peakOvershoot": 226}
    check("direction reversal matches DSU (peak within 40px, returns to start)", abs(over - rev["peakOvershoot"]) <= 40 and abs(c[-1][1] - 1200) < 5, f"peak +{over} vs DSU +{rev['peakOvershoot']}, end {c[-1][1] - 1200}")
    prevented = pg.evaluate("(() => { const e = new WheelEvent('wheel', {deltaY: 100, ctrlKey: true, bubbles: true, cancelable: true}); document.body.dispatchEvent(e); return e.defaultPrevented })()")
    check("Ctrl + wheel left to the browser (zoom works)", not prevented)

    # ---------- 2. ScrollTrigger stays in step, both directions ----------
    settle(pg, 0)
    pg.mouse.move(683, 400)
    for _ in range(30): pg.mouse.wheel(0, 120); pg.wait_for_timeout(40)
    pg.wait_for_timeout(900)
    st = pg.evaluate("({y: scrollY, st: ScrollTrigger.getAll()[0] ? ScrollTrigger.getAll()[0].scroll() : null, n: ScrollTrigger.getAll().length})")
    check("ScrollTrigger reads the same scroll position", st["st"] is not None and abs(st["st"] - st["y"]) < 2, st)
    settle(pg, pg.evaluate("document.querySelector('[data-journey]').getBoundingClientRect().top + scrollY - innerHeight * 0.7"))
    before = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.journey__line')).strokeDashoffset)")
    for _ in range(4): pg.mouse.wheel(0, 120); pg.wait_for_timeout(40)
    pg.wait_for_timeout(900)
    down = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.journey__line')).strokeDashoffset)")
    for _ in range(4): pg.mouse.wheel(0, -120); pg.wait_for_timeout(40)
    pg.wait_for_timeout(900)
    up = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.journey__line')).strokeDashoffset)")
    check("scrubbed journey path draws on scroll down and undraws on scroll up", down < before and up > down, f"{before:.3f} > {down:.3f} < {up:.3f}")
    vis = pg.evaluate("[...document.querySelectorAll('.pillar, .stage')].every(e => getComputedStyle(e).opacity === '1')")
    check("reveal animations completed after scrolling past", vis)
    # reference layout: all four chapters share one row, so the index follows the chosen chapter link
    pg.locator('[data-chapter-link="move"]').click(); pg.wait_for_timeout(1500)
    check("chapter index follows the chosen chapter", pg.evaluate("document.querySelector('.experience').dataset.chapter") == "move")

    # ---------- 3. Anchors, keyboard, header ----------
    settle(pg, 0)
    pg.locator('.hero__actions a[href="#enquire"]').click(); pg.wait_for_timeout(1800)
    top = pg.evaluate("document.getElementById('enquire').getBoundingClientRect().top")
    check("anchor link glides to its target", 0 <= top < 200 and pg.evaluate("location.hash") == "#enquire", round(top))
    check("anchor target receives focus", pg.evaluate("document.activeElement.id") == "enquire" or pg.evaluate("document.getElementById('enquire').contains(document.activeElement)"))
    settle(pg, 2000)
    pg.evaluate("document.activeElement.blur()")
    pg.keyboard.press("PageDown"); pg.wait_for_timeout(700)
    check("keyboard PageDown scrolls natively", pg.evaluate("scrollY") > 2300)
    pg.keyboard.press("Home"); pg.wait_for_timeout(900)
    check("keyboard Home returns to top", pg.evaluate("scrollY") < 5)

    # ---------- 4. Overlays release the page ----------
    settle(pg, pg.evaluate("document.querySelector('.gallery__open').getBoundingClientRect().top + scrollY - 200"))
    pg.locator(".gallery__open").first.click(); pg.wait_for_timeout(300)
    y = pg.evaluate("scrollY"); pg.mouse.wheel(0, 400); pg.wait_for_timeout(700)
    check("page does not scroll behind the open lightbox", abs(pg.evaluate("scrollY") - y) < 2)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.mouse.move(683, 400); pg.mouse.wheel(0, 400); pg.wait_for_timeout(900)
    check("page scrolls again after the lightbox closes", pg.evaluate("scrollY") - y > 300)
    check("no console errors on desktop run", not errors, errors[:3])
    ctx.close()

    # ---------- 5. Preloader: locked while shown, released after ----------
    ctx = b.new_context(viewport={"width": 1366, "height": 768}); pg = ctx.new_page()
    pg.goto(BASE); pg.wait_for_timeout(600)
    pg.mouse.move(683, 400); pg.mouse.wheel(0, 800); pg.wait_for_timeout(500)
    check("no scrolling behind the preloader", pg.evaluate("scrollY") < 2)
    pg.wait_for_timeout(3000)
    pg.mouse.wheel(0, 800); pg.wait_for_timeout(900)
    check("scrolling works after the preloader", pg.evaluate("scrollY") > 600)
    ctx.close()

    # ---------- 6. Mobile menu lock releases ----------
    ctx, pg = fresh(b, viewport={"width": 1024, "height": 768})
    pg.goto(BASE); pg.wait_for_timeout(1200)
    pg.locator("[data-menu-toggle]").click(); pg.wait_for_timeout(300)
    pg.mouse.move(900, 600); pg.mouse.wheel(0, 500); pg.wait_for_timeout(600)
    check("page does not scroll behind the open menu (1024px)", pg.evaluate("scrollY") < 2)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.mouse.wheel(0, 500); pg.wait_for_timeout(900)
    check("page scrolls after the menu closes", pg.evaluate("scrollY") > 300, pg.evaluate("`y ${scrollY} ${document.documentElement.className} ${document.elementFromPoint(900,600)?.className}`"))
    ctx.close()

    # ---------- 7. Native where it must be ----------
    ctx, pg = fresh(b, viewport={"width": 1366, "height": 768}, reduced_motion="reduce")
    pg.goto(BASE); pg.wait_for_timeout(800)
    check("reduced motion: smoothing off, native scrolling", not pg.evaluate("SmoothScroll.active") and "lenis" not in pg.evaluate("document.documentElement.className"))
    ctx.close()
    ctx, pg = fresh(b, viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    pg.goto(BASE); pg.wait_for_timeout(800)
    check("touch phone: native scrolling kept", not pg.evaluate("SmoothScroll.active"))
    ctx.close()
    ctx = b.new_context(viewport={"width": 1366, "height": 768}, java_script_enabled=False); pg = ctx.new_page()
    pg.goto(BASE); pg.mouse.move(683, 400); pg.mouse.wheel(0, 800); pg.wait_for_timeout(500)
    check("JavaScript off: page scrolls natively", pg.evaluate("scrollY") > 600)
    check("JavaScript off: no lock classes", "is-preloading" not in (pg.locator("html").get_attribute("class") or ""))
    ctx.close()

    # ---------- 8. Viewports and browser zoom (zoom = narrower CSS viewport at higher pixel ratio) ----------
    def sweep(label, w, h, dsf=1):
        ctx, pg = fresh(b, viewport={"width": w, "height": h}, device_scale_factor=dsf)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(BASE); pg.wait_for_timeout(900)
        pg.mouse.move(w // 2, h // 2)
        maxy = pg.evaluate("document.documentElement.scrollHeight - innerHeight")
        for _ in range(400):
            pg.mouse.wheel(0, 400)
            if _ % 20 == 19:
                pg.wait_for_timeout(250)
                if pg.evaluate("scrollY") >= maxy - 2: break
        pg.wait_for_timeout(900)
        bottom = pg.evaluate("scrollY") >= pg.evaluate("document.documentElement.scrollHeight - innerHeight") - 2
        for _ in range(400):
            pg.mouse.wheel(0, -400)
            if _ % 20 == 19:
                pg.wait_for_timeout(250)
                if pg.evaluate("scrollY") < 2: break
        pg.wait_for_timeout(900)
        top = pg.evaluate("scrollY") < 2
        over = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        check(f"{label}: wheel top>bottom>top, no overflow, no errors", bottom and top and over <= 0 and not errs, f"bottom={bottom} top={top} overflow={over} errors={errs[:1]}")
        ctx.close()

    for w in (320, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920, 2560):
        sweep(f"{w}px", w, 900 if w > 430 else 800)
    for z in (0.67, 0.75, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 2.0):
        sweep(f"zoom {int(z * 100)}% at 1366", round(1366 / z), round(768 / z), z)
    b.close()

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
