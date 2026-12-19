# Graph Report - DPS  (2026-12-19)

## Corpus Check
- Corpus is ~24,289 words - fits in a single context window. You may not need a graph.

## Summary
- 358 nodes · 655 edges · 14 communities (13 shown, 1 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.85)
- Token cost: 274,139 input · 0 output

## Community Hubs (Navigation)
- SCSS Tokens and Mixins
- SmoothScroll 2.0 Lenis Engine
- Homepage Sections and Scroll Design
- Agent Rules and Build Assets
- Header and Reference Layout
- QA Test Scripts
- Design Decisions and Preloader
- Base Styles and Doodles
- Package Dependencies
- Astra Delegation Script
- Astra Fallback Script
- Fallback Script Tests
- Astra Script Tests

## God Nodes (most connected - your core abstractions)
1. `scss/base/_tokens.scss (design tokens)` - 19 edges
2. `.hero (indigo panel + full-bleed photo slider, margin-top -masthead-h)` - 16 edges
3. `abstracts/_index.scss (Sass helpers)` - 15 edges
4. `scss/sections/_reference-home.scss (imported last, supersedes earlier visuals)` - 12 edges
5. `index.html (homepage)` - 12 edges
6. `main.scss (SCSS entry)` - 12 edges
7. `Playful hover moments (reduced-motion: no-preference AND hover: hover)` - 12 edges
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
- `Script load order: GSAP > ScrollTrigger > SmoothScrollOptions > smoothscroll.min.js > js/main.js (module)` --references--> `Vendor: GSAP 3.15.1, ScrollTrigger, Swiper 14.5.0`  [EXTRACTED]
  index.html → docs/PROJECT_STATUS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **SmoothScroll 2.0.0 integration (options, bundle, GSAP ticker/ScrollTrigger, preloader lock)** — docs_project_status_smoothscroll_2_0_0, assets_js_smoothscroll_min, index_smoothscroll_options, index_script_load_order, docs_project_status_preloader_lock_failsafe, docs_project_status_native_scroll_fallbacks [EXTRACTED 1.00]
- **HTML data-* hooks wired to js/main.js component modules** — js_main, index_hero_slideshow, js_components_hero_slider, index_admissions_enquiry_form, js_components_enquiry_form, index_learning_journey, js_components_journey, index_day_at_millennium_chapters, js_components_motion, index_site_header, js_components_navigation [INFERRED 0.85]
- **Beta crawl and index restrictions across pages, robots and host** — docs_project_status_beta_noindex, docs_deployment_beta_crawl_restrictions, robots, docs_deployment_htaccess, docs_deployment_host_robots, coming_soon, index [EXTRACTED 1.00]
- **Reduced-motion-guarded animation set** — scss_components_playful_playful_hover_layer, scss_components_playful_icon_flicker_spin, scss_components_playful_hop, scss_components_playful_wiggle, scss_sections_hero_plane_drift, scss_sections_hero_hero_slide, scss_sections_hero_hero_notes, scss_base_base_reduced_motion_global, scss_layout_chrome_preloader [EXTRACTED 1.00]
- **Scroll lock without layout shift** — scss_base_base_scroll_lock, scss_base_base_html_scroll_setup, scss_layout_chrome_preloader, scss_sections_community_admissions_lightbox, scss_layout_header_primary_nav [INFERRED 0.85]
- **Transparent masthead over hero and its reference-home overrides** — scss_layout_header_site_header_overlay, scss_layout_header_is_scrolled, scss_sections_hero_hero, scss_sections_hero_hero_media, scss_base_tokens_masthead_h, scss_sections_reference_home_masthead_solid, scss_sections_reference_home_hero_overrides [INFERRED 0.85]

## Communities (14 total, 1 thin omitted)

### Community 0 - "SCSS Tokens and Mixins"
Cohesion: 0.07
Nodes (54): abstracts/_index.scss (Sass helpers), Breakpoints $bp-sm 480 / md 768 / lg 1024 / xl 1200 / xxl 1440, @mixin down($max) (max-width minus 0.02px), @mixin hover (hover: hover and pointer: fine), @mixin motion-ok (prefers-reduced-motion: no-preference), @mixin up($min) (min-width breakpoint), Global prefers-reduced-motion: reduce guard (durations 0.01ms), scss/base/_tokens.scss (design tokens) (+46 more)

### Community 1 - "SmoothScroll 2.0 Lenis Engine"
Cohesion: 0.06
Nodes (41): advance(), allowed(), anchorTarget(), anchorY(), checkOverflow(), clamp(), cleanUpClassName(), constructor() (+33 more)

### Community 2 - "Homepage Sections and Scroll Design"
Cohesion: 0.06
Nodes (35): Signature move: learning-journey path drawn with scroll, Transparent masthead over hero, solid on scroll; header hides on scroll down, Vendor: GSAP 3.15.1, ScrollTrigger, Swiper 14.5.0, Community section (data-gallery, news/events data-adaptive-carousel), A day at Millennium chapters (data-chapter: imagine, investigate, move, connect), FAQ accordion (data-accordion), Learning journey (data-journey, stage toggles: Early, Primary, Middle, Senior), Lightbox dialog (data-lightbox) (+27 more)

### Community 3 - "Agent Rules and Build Assets"
Cohesion: 0.07
Nodes (32): AGENTS.md (agent working rules), Claude Code lead / Astra delegated work packages, Website Engineering Standards library (read-only), assets/css/smoothscroll.min.css, assets/js/smoothscroll.min.js, coming-soon.html (placeholder for unbuilt inner pages), css/main.css (compiled, npm run build:css), DEPLOYMENT.md (GitHub and static-site deployment) (+24 more)

### Community 4 - "Header and Reference Layout"
Cohesion: 0.14
Nodes (27): home-reference body class, --masthead-h 4.75rem / --utility-h 2.375rem, .is-scrolled masthead border/shadow state, .masthead (translucent white + backdrop blur), .menu-open: overlay masthead turns solid, .site-header sticky (utility bar scrolls away, masthead stays), .site-header.is-hidden (hidden reading down, back on scroll up), .site-header--overlay:not(.is-scrolled) transparent masthead over hero (+19 more)

### Community 5 - "QA Test Scripts"
Cohesion: 0.14
Nodes (5): check(), fresh(), settle(), sweep(), trial()

### Community 6 - "Design Decisions and Preloader"
Cohesion: 0.11
Nodes (15): Hand-drawn doodle sprite (d-sparks, d-squiggle, d-plane, d-trail, d-swirl), Illustrative Unsplash photography (docs/asset-register.tsv), Playful school-kids motion (value icons flicker and spin, tossed tiles, write-on notes), Preloader: Four Quadrants concept (shield draws, quadrants fill, logo settles), Information the school must confirm (grades, curriculum, fees, contacts, photos), Inline head script (no-js -> js, is-preloading, session skip, 8 s failsafe), Hero slideshow (data-hero-slider, data-hero-notes, data-hero-dots, data-hero-pause), Our School section: 'A new chapter in the DPS story' with four pillars (+7 more)

### Community 7 - "Base Styles and Doodles"
Cohesion: 0.14
Nodes (16): .container layout wrapper, .demo-note / .tag--demo placeholder-content labels, .doodle hand-drawn sprite strokes (pointer-events: none), @font-face Gabarito / Hanken Grotesk / Caveat (self-hosted woff2, swap), html scroll-padding-top + scrollbar-gutter: stable, .note handwritten margin note (Caveat, child's voice), Custom page scrollbar (webkit + scrollbar-color fallback), html.is-locked / html.is-preloading body { overflow: hidden } scroll lock (+8 more)

### Community 8 - "Package Dependencies"
Cohesion: 0.13
Nodes (14): description, devDependencies, gsap, sass, swiper, name, private, scripts (+6 more)

### Community 9 - "Astra Delegation Script"
Cohesion: 0.31
Nodes (12): block(), budget(), classify_failure(), die(), execute(), gate(), load_state(), lock() (+4 more)

### Community 10 - "Astra Fallback Script"
Cohesion: 0.33
Nodes (13): claude_available(), collab_disabled(), conf(), deps_done(), field(), log(), now(), outside_files() (+5 more)

### Community 11 - "Fallback Script Tests"
Cohesion: 0.27
Nodes (9): ASTRA_COLLAB_DIR, FALLBACK_IDLE_MIN, FALLBACK_REPO, FALLBACK_TRANSCRIPTS, fb(), ok(), PATH, test-fallback.sh script (+1 more)

### Community 12 - "Astra Script Tests"
Cohesion: 0.50
Nodes (4): ASTRA_COLLAB_DIR, check(), PATH, test-astra.sh script

## Ambiguous Edges - Review These
- `.site-header--overlay:not(.is-scrolled) transparent masthead over hero` → `.home-reference .masthead solid white (no backdrop blur)`  [AMBIGUOUS]
  scss/sections/_reference-home.scss · relation: conceptually_related_to

## Knowledge Gaps
- **26 isolated node(s):** `gsap`, `sass`, `swiper`, `ASTRA_COLLAB_DIR`, `PATH` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 75 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `scss/sections/_reference-home.scss (imported last, supersedes earlier visuals)` connect `Header and Reference Layout` to `SCSS Tokens and Mixins`, `Agent Rules and Build Assets`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **What connects `gsap`, `sass`, `swiper` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `SCSS Tokens and Mixins` be split into smaller, more focused modules?**
  _Cohesion score 0.07364114552893045 - nodes in this community are weakly interconnected._
- **Why does `Playful school-kids motion (value icons flicker and spin, tossed tiles, write-on notes)` connect `Design Decisions and Preloader` to `SCSS Tokens and Mixins`, `Homepage Sections and Scroll Design`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `SmoothScroll 2.0 Lenis Engine` be split into smaller, more focused modules?**
  _Cohesion score 0.0647307924984876 - nodes in this community are weakly interconnected._
- **Why does `scss/components/_playful.scss (playful motion styles)` connect `SCSS Tokens and Mixins` to `Design Decisions and Preloader`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `.site-header--overlay:not(.is-scrolled) transparent masthead over hero` and `.home-reference .masthead solid white (no backdrop blur)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._