# Graph Report - DPS  (2026-12-23)

## Corpus Check
- 30 files · ~37,577 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 20 file(s) not represented in the graph (top: .scss 13, (none) 4, .css 2)

## Summary
- 376 nodes · 689 edges · 16 communities (14 shown, 2 thin omitted)
- Extraction: 93% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `820ce36a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- scss/base/_tokens.scss (design tokens)
- smoothscroll.js
- theme-2.js
- index.html (homepage)
- .hero (indigo panel + full-bleed photo slider, margin-top -masthead-h)
- scroll.py
- PRODUCT.md (product brief)
- CLAUDE.md
- package.json
- astra.sh
- fallback.sh
- test-fallback.sh
- test-astra.sh
- layout/_header.scss
- main.js

## God Nodes (most connected - your core abstractions)
1. `scss/base/_tokens.scss (design tokens)` - 19 edges
2. `.hero (indigo panel + full-bleed photo slider, margin-top -masthead-h)` - 16 edges
3. `abstracts/_index.scss (Sass helpers)` - 15 edges
4. `Playful hover moments (reduced-motion: no-preference AND hover: hover)` - 12 edges
5. `main.scss (SCSS entry)` - 12 edges
6. `index.html (homepage)` - 12 edges
7. `scss/sections/_reference-home.scss (imported last, supersedes earlier visuals)` - 12 edges
8. `.home-reference section restyles (pillar list, 4-up stages, polaroid chapters, campus mosaic, news column, admissions arch)` - 11 edges
9. `start()` - 9 edges
10. `tick()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Homepage mode Persuade (Wonder, Discover, Explore, Aspire)` --semantically_similar_to--> `Scroll design feeling curve (curiosity > trust > growth > delight > belonging > resolve)`  [INFERRED] [semantically similar]
  PRODUCT.md → docs/PROJECT_STATUS.md
- `scss/base/_tokens.scss (design tokens)` --references--> `--f-body Hanken Grotesk`  [EXTRACTED]
  docs/PROJECT_STATUS.md → scss/base/_tokens.scss
- `scss/base/_tokens.scss (design tokens)` --references--> `Scrollbar tokens --scrollbar-track/thumb/thumb-hover (Doc 07 s7)`  [EXTRACTED]
  docs/PROJECT_STATUS.md → scss/base/_tokens.scss
- `scss/base/_tokens.scss (design tokens)` --references--> `Spacing --space-section / --gutter / --container 1320px`  [EXTRACTED]
  docs/PROJECT_STATUS.md → scss/base/_tokens.scss
- `window.SmoothScrollOptions = { respectReducedMotion: true }` --implements--> `Native scroll kept for touch, reduced motion, keyboard, zoom, nested scroll, locks, no-JS`  [INFERRED]
  index.html → docs/PROJECT_STATUS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Beta crawl and index restrictions across pages, robots and host** — docs_project_status_beta_noindex, docs_deployment_beta_crawl_restrictions, robots, docs_deployment_htaccess, docs_deployment_host_robots, coming_soon, index [EXTRACTED 1.00]
- **Reduced-motion-guarded animation set** — scss_components_playful_playful_hover_layer, scss_components_playful_icon_flicker_spin, scss_components_playful_hop, scss_components_playful_wiggle, scss_sections_hero_plane_drift, scss_sections_hero_hero_slide, scss_sections_hero_hero_notes, scss_base_base_reduced_motion_global, scss_layout_chrome_preloader [EXTRACTED 1.00]
- **SmoothScroll 2.0.0 integration (options, bundle, GSAP ticker/ScrollTrigger, preloader lock)** — docs_project_status_smoothscroll_2_0_0, assets_js_smoothscroll_min, index_smoothscroll_options, index_script_load_order, docs_project_status_preloader_lock_failsafe, docs_project_status_native_scroll_fallbacks [EXTRACTED 1.00]
- **HTML data-* hooks wired to js/main.js component modules** — js_main, index_hero_slideshow, js_components_hero_slider, index_admissions_enquiry_form, js_components_enquiry_form, index_learning_journey, js_components_journey, index_day_at_millennium_chapters, js_components_motion, index_site_header, js_components_navigation [INFERRED 0.85]
- **Scroll lock without layout shift** — scss_base_base_scroll_lock, scss_base_base_html_scroll_setup, scss_layout_chrome_preloader, scss_sections_community_admissions_lightbox, scss_layout_header_primary_nav [INFERRED 0.85]
- **Transparent masthead over hero and its reference-home overrides** — scss_layout_header_site_header_overlay, scss_layout_header_is_scrolled, scss_sections_hero_hero, scss_sections_hero_hero_media, scss_base_tokens_masthead_h, scss_sections_reference_home_masthead_solid, scss_sections_reference_home_hero_overrides [INFERRED 0.85]

## Communities (16 total, 2 thin omitted)

### Community 0 - "scss/base/_tokens.scss (design tokens)"
Cohesion: 0.07
Nodes (57): home-reference body class, abstracts/_index.scss (Sass helpers), Breakpoints $bp-sm 480 / md 768 / lg 1024 / xl 1200 / xxl 1440, @mixin down($max) (max-width minus 0.02px), @mixin hover (hover: hover and pointer: fine), @mixin up($min) (min-width breakpoint), scss/base/_tokens.scss (design tokens), --c-coral #f2705e (playful accent) (+49 more)

### Community 1 - "smoothscroll.js"
Cohesion: 0.06
Nodes (41): advance(), allowed(), anchorTarget(), anchorY(), checkOverflow(), clamp(), cleanUpClassName(), constructor() (+33 more)

### Community 2 - "theme-2.js"
Cohesion: 0.17
Nodes (14): clamp(), COURSE, END, growState(), initDay(), initDock(), initGrow(), initMotionControl() (+6 more)

### Community 3 - "index.html (homepage)"
Cohesion: 0.07
Nodes (31): AGENTS.md (agent working rules), Claude Code lead / Astra delegated work packages, Website Engineering Standards library (read-only), assets/css/smoothscroll.min.css, assets/js/smoothscroll.min.js, coming-soon.html (placeholder for unbuilt inner pages), css/main.css (compiled, npm run build:css), DEPLOYMENT.md (GitHub and static-site deployment) (+23 more)

### Community 4 - ".hero (indigo panel + full-bleed photo slider, margin-top -masthead-h)"
Cohesion: 0.11
Nodes (30): @mixin motion-ok (prefers-reduced-motion: no-preference), .container layout wrapper, .demo-note / .tag--demo placeholder-content labels, .doodle hand-drawn sprite strokes (pointer-events: none), @font-face Gabarito / Hanken Grotesk / Caveat (self-hosted woff2, swap), html scroll-padding-top + scrollbar-gutter: stable, .note handwritten margin note (Caveat, child's voice), Custom page scrollbar (webkit + scrollbar-color fallback) (+22 more)

### Community 5 - "scroll.py"
Cohesion: 0.12
Nodes (5): check(), fresh(), settle(), sweep(), trial()

### Community 6 - "PRODUCT.md (product brief)"
Cohesion: 0.14
Nodes (12): Hand-drawn doodle sprite (d-sparks, d-squiggle, d-plane, d-trail, d-swirl), Illustrative Unsplash photography (docs/asset-register.tsv), Playful school-kids motion (value icons flicker and spin, tossed tiles, write-on notes), Information the school must confirm (grades, curriculum, fees, contacts, photos), Hero slideshow (data-hero-slider, data-hero-notes, data-hero-dots, data-hero-pause), Our School section: 'A new chapter in the DPS story' with four pillars, Four value pillar cards (gold, red, blue, navy motifs), Inline SVG sprite (i-* icons, m-* motifs, d-* doodles) (+4 more)

### Community 8 - "package.json"
Cohesion: 0.13
Nodes (14): description, devDependencies, gsap, sass, swiper, name, private, scripts (+6 more)

### Community 9 - "astra.sh"
Cohesion: 0.31
Nodes (12): block(), budget(), classify_failure(), die(), execute(), gate(), load_state(), lock() (+4 more)

### Community 10 - "fallback.sh"
Cohesion: 0.33
Nodes (13): claude_available(), collab_disabled(), conf(), deps_done(), field(), log(), now(), outside_files() (+5 more)

### Community 11 - "test-fallback.sh"
Cohesion: 0.27
Nodes (9): ASTRA_COLLAB_DIR, FALLBACK_IDLE_MIN, FALLBACK_REPO, FALLBACK_TRANSCRIPTS, fb(), ok(), PATH, test-fallback.sh script (+1 more)

### Community 12 - "test-astra.sh"
Cohesion: 0.50
Nodes (4): ASTRA_COLLAB_DIR, check(), PATH, test-astra.sh script

### Community 14 - "layout/_header.scss"
Cohesion: 0.33
Nodes (10): .is-scrolled masthead border/shadow state, .masthead (translucent white + backdrop blur), .menu-open: overlay masthead turns solid, $nav-bp: 1180px, .primary-nav (desktop dropdowns >=1180px, fixed drawer below), .site-header sticky (utility bar scrolls away, masthead stays), .site-header.is-hidden (hidden reading down, back on scroll up), .site-header--overlay:not(.is-scrolled) transparent masthead over hero (+2 more)

### Community 27 - "main.js"
Cohesion: 0.07
Nodes (36): QA suite (qa/shoot.py, qa/interact.py 41 checks, qa/scroll.py 45 checks, enquiry and capacity tests), Signature move: learning-journey path drawn with scroll, Transparent masthead over hero, solid on scroll; header hides on scroll down, Community section (data-gallery, news/events data-adaptive-carousel), A day at Millennium chapters (data-chapter: imagine, investigate, move, connect), FAQ accordion (data-accordion), Learning journey (data-journey, stage toggles: Early, Primary, Middle, Senior), Lightbox dialog (data-lightbox) (+28 more)

## Ambiguous Edges - Review These
- `.site-header--overlay:not(.is-scrolled) transparent masthead over hero` → `.home-reference .masthead solid white (no backdrop blur)`  [AMBIGUOUS]
  scss/sections/_reference-home.scss · relation: conceptually_related_to

## Knowledge Gaps
- **26 isolated node(s):** `gsap`, `sass`, `swiper`, `FAQ accordion (data-accordion)`, `Campus section` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 80 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Playful school-kids motion (value icons flicker and spin, tossed tiles, write-on notes)` connect `PRODUCT.md (product brief)` to `scss/base/_tokens.scss (design tokens)`, `main.js`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Playful hover moments (reduced-motion: no-preference AND hover: hover)` (e.g. with `@mixin motion-ok (prefers-reduced-motion: no-preference)` and `.home-reference hover reset: translateY(-2px), box-shadow none, animation none on .pillar__motif / .stage__photo`) actually correct?**
  _`Playful hover moments (reduced-motion: no-preference AND hover: hover)` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `gsap`, `sass`, `swiper` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `scss/base/_tokens.scss (design tokens)` be split into smaller, more focused modules?**
  _Cohesion score 0.07168458781362007 - nodes in this community are weakly interconnected._
- **Why does `scss/components/_playful.scss (playful motion styles)` connect `scss/base/_tokens.scss (design tokens)` to `PRODUCT.md (product brief)`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `smoothscroll.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0647307924984876 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `.site-header--overlay:not(.is-scrolled) transparent masthead over hero` and `.home-reference .masthead solid white (no backdrop blur)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._