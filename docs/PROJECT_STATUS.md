# DPS Millennium International School: homepage (HTML phase)

Status as of 2026-12-19. Static HTML/CSS/JS homepage, ready for review and later SCF-based WordPress conversion. Beta: the page is `noindex, nofollow, noarchive`.

## Run it

ES modules do not load from `file://`. Serve the folder over HTTP:

```
python -m http.server 4510 --bind 127.0.0.1     # then open http://127.0.0.1:4510/
npm run build:css                                 # after any SCSS change (sass, compressed, no source map)
```

## Structure

- `index.html`: the homepage; `coming-soon.html`: placeholder that every unbuilt inner page links to (`?page=...`).
- `scss/` (abstracts, base, components, layout, sections) compiled to `css/main.css`.
- `js/main.js` imports `js/components/*`: navigation, disclosure (stage expanders, FAQ accordion), adaptive-carousel (Doc 07 Section 21 capacity formula, Swiper lazy-loaded only when needed), journey (measured curve through the stage photos), motion (preloader, chapter environment, GSAP choreography), enquiry-form, lightbox.
- `assets/js/smoothscroll.js` is the approved master, byte-identical (SHA-256 `3cf463bf...47d0`). Loaded with `window.SmoothScrollOptions = { respectReducedMotion: true }`, deferred before GSAP, ScrollTrigger and the module.
- Vendor: GSAP 3.15.1, ScrollTrigger, Swiper 14.5.0 in `assets/js/vendor/`.

## Design system

- Palette sampled from the logo: indigo `#1A0097`, green `#17800B`, gold `#D9A000`, red, blue; plus sun yellow `#FFD02B` and coral `#F2705E` as campaign accents. Page background is pure white (`#FFFFFF`, changed from ivory on owner request, 2026-12-19); ink `#16123F`. Tokens live in `scss/base/_tokens.scss`.
- Section bands (owner reference, 2026-12-19): indigo hero panel with a hand-cut edge over a full-bleed photo, white Our School with a coral shape, lavender Learning, the chapter colours in Experience, green Campus, white Community, sun-yellow Admissions, indigo footer.
- Hand-drawn doodles (sprite symbols `d-sparks`, `d-squiggle`, `d-plane`, `d-trail`, `d-swirl`) add the playful layer; the hero ones draw in after the preloader.
- Header: hides while scrolling down, returns on scroll up (stays while a menu is open or keyboard focus is inside). Buttons never wrap; the masthead Visit Us button appears from 1440px (the utility bar always has it).
- The four emblem quadrants give the sections their personalities: gold book (Our School, Experience), red globe, blue waves (Campus), navy stars (Admissions).
- Type: Gabarito (display), Hanken Grotesk (body), Caveat for the handwritten "notes". The notes replace eyebrow labels and carry the child's voice ("Why is the sea salty?").
- Shapes: arches, circles and the shield, all taken from the emblem. No gradients across hues, no glows.

## Scroll design (scroll-craft brief)

- Feeling curve: curiosity (hero questions) > trust (Our School shield assembling) > growth (journey path climbing) > delight, the peak (A day at Millennium: sticky chapter index, the page colour changes for each chapter: Imagine, Investigate, Move, Connect) > belonging (campus, community) > resolve (admissions starfield, the footer repeats the campaign line).
- Signature move: the learning-journey path, measured through the foot of each stage photo and drawn with the scroll on desktop.
- No scroll cue, no section counters, no scroll-jacking. With reduced motion there is no preloader, no GSAP and all content is visible; the chapter colour still follows the reader.

## Preloader

The Four Quadrants concept: the shield outline draws in, the four emblem quadrants fill, the logo settles, then the preloader lifts. Pure SVG and CSS, animating only transform, opacity and stroke-dashoffset. Shown for at least 1.65 s, hidden on `load`, failsafe at 6 s, shown once per session, skipped with reduced motion and absent without JS (class is set by the inline head script). Frames: `qa/shots/interact/preloader-*.png`.

## Verification (2026-12-19)

| Check | Result |
|---|---|
| `python qa/shoot.py` at 1440, 1280, 820, 390, 320 | No console errors, failed requests or horizontal overflow |
| `python qa/interact.py` | 36/36 (includes header hide and return): preloader frames and exit, session skip, keyboard dropdowns, Escape and focus return, stage expanders, chapter environment, FAQ hash links, form validation and the "not sent" demo message, lightbox keys and focus, skip link, mobile drawer, sticky CTA, reduced motion, no-JS |
| `node tests/enquiry-validate.test.mjs` | 130 cases passed |
| `node tests/capacity.test.mjs` | passed |
| Impeccable detector | Remaining: 12 `cramped-padding` false positives (full-bleed sections and the FAQ hairline). The doodles go against Impeccable's ban on sketch SVG; they are kept on purpose because the owner's reference asks for them |
| Unslop pass | Light slop. Fixed: radial colour washes in hero and admissions, the side-stripe chapter index (now a dot), red "Demo" pills (now quiet outline tags), a multi-hue gradient (now four stage segments), weight 900 headings |

Lighthouse 12.8.2, mobile, simulated throttling, local `http.server` (no compression, no cache headers). Before = the same page with the preloader removed. Two to three runs each:

| | Perf | A11y | Best practices | SEO | LCP (simulated) | LCP (observed) | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Before (no preloader) | 59 to 70 | 100 | 100 | 66 | 11.9 to 12.0 s | 0.68 s | 160 to 390 ms | 0 to 0.003 |
| After (preloader) | 75 to 76 | 96 to 100 | 100 | 66 | 5.3 to 5.4 s | 0.40 s | 140 to 156 ms | 0.007 to 0.011 |

Read these with care. SEO 66 is the intended `noindex` beta. The simulated LCP is dominated by the local server sending 2.2 MB uncompressed; Lighthouse estimates 174 KiB from text compression and 321 KiB from responsive images. The preloader does not make the page faster for a first-time visitor; it holds the page for at least 1.65 s by design. The lede paragraph is the LCP element and is no longer hidden by the intro animation.

Not verified: real iOS/Android devices, Safari and Firefox engines (all automated checks ran in Chromium), browser zoom beyond what the 320px viewport implies, screen-reader announcement order, W3C HTML validation.

## Information the school must confirm

Grades and age bands per stage, curriculum and affiliation, fees, transport areas, admission policy and documents, open house dates, contact address, phone, email, office hours, social accounts, the DPS Group wording and sister-school names, leadership names, the privacy policy, and the real campus photography. Every such place is marked "to be confirmed" or labelled demo in the page.

## Illustrative assets

All 31 photographs are free Unsplash License demo images, listed with photographer and source in `docs/asset-register.tsv`. Two photographer names (gallery-smile-teen, gallery-toddler) still need recording from their Unsplash pages. None show the DPS Millennium campus, uniforms or students. The logo is the supplied file, cropped to a circle and unchanged otherwise.

## WordPress conversion notes

- Each section has `data-section` and HTML comments naming the SCF fields (headings, notes, copy, images, repeaters for pillars, stages, chapters, spaces, gallery, news, steps, FAQ).
- Styles are parent-scoped (`.rich-text`, section classes) so editor content can drop in.
- The enquiry form validates on the client only and says plainly that nothing is sent. Hook it to the real handler (with server-side validation, nonce and spam protection) during conversion.
- News and events are placeholders; map them to posts and an events type. Let WordPress generate `srcset`.

## Collaboration

Claude Code led and integrated. Astra (economy mode) delivered work package wp1: `js/components/enquiry-form.js`, `js/components/lightbox.js` and `tests/enquiry-validate.test.mjs`, reviewed and merged by Claude. Astra also suggested moving `novalidate` from the markup into the module.

## Known limitations

- No `srcset` or AVIF yet; photographs are single WebP sizes.
- The custom master QA checklist (Doc 01 Section 12) is not in this repo; the owner should supply it.
- Behance research and the GEMS reference study were not carried out in this phase.
- `AGENTS.md` still has its template placeholder.
- Impeccable v4.13.16 is available; it was not updated.

## Next step

Owner review of the page. Then: supply confirmed school information and photography, run real-device checks, and start the WordPress conversion.
