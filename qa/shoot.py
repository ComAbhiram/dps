"""Visual and technical smoke check for the homepage.

Usage: python qa/shoot.py [base_url] [out_dir]
Captures full-page screenshots at desktop, tablet and mobile widths (after scrolling the page
so once-only scroll animations have played), reports console errors, failed requests and
horizontal overflow. Exit code 1 when any error or overflow is found.
"""
import sys, json, pathlib
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4510/"
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "qa/shots")
OUT.mkdir(parents=True, exist_ok=True)
VIEWPORTS = {"desktop": (1440, 900), "laptop": (1280, 800), "tablet": (820, 1180), "mobile": (390, 844), "mobile-s": (320, 640)}

def scroll_through(page):
    page.evaluate("""async () => {
      const step = Math.round(innerHeight * 0.6);
      for (let y = 0; y < document.body.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
      document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
      await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
      scrollTo(0, 0); await new Promise(r => setTimeout(r, 400));
    }""")

problems = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, (w, h) in VIEWPORTS.items():
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("requestfailed", lambda r: errors.append(f"requestfailed: {r.url}"))
        page.on("response", lambda r: errors.append(f"http {r.status}: {r.url}") if r.status >= 400 else None)
        page.goto(BASE, wait_until="load")
        page.wait_for_timeout(2600)  # preloader + hero intro
        scroll_through(page)
        overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        page.screenshot(path=str(OUT / f"{name}.png"), full_page=True)
        if overflow > 0:
            problems.append(f"{name}: horizontal overflow {overflow}px")
        problems += [f"{name}: {e}" for e in errors]
        ctx.close()
    browser.close()

print(json.dumps(problems, indent=1) if problems else "no console errors, failed requests or overflow")
sys.exit(1 if problems else 0)
