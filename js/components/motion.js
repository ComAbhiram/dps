// Motion language. One authored moment per section, never the same entrance twice.
// Every element is visible in the HTML/CSS; GSAP only runs when it loaded and the visitor
// has not asked for reduced motion (Doc 17, Sections 1 and 15).

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Chapter environment (works without GSAP and with reduced motion) ----------
export function initChapters() {
  const section = document.querySelector('.experience');
  if (!section || !('IntersectionObserver' in window)) return;
  const links = [...section.querySelectorAll('[data-chapter-link]')];
  const setChapter = (name) => {
    section.dataset.chapter = name;
    links.forEach((link) => {
      if (link.dataset.chapterLink === name) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.isIntersecting && setChapter(entry.target.dataset.chapter));
  }, { rootMargin: '-45% 0px -45% 0px' });
  section.querySelectorAll('.chapter').forEach((chapter) => io.observe(chapter));
  setChapter('imagine');
}

// ---------- Preloader: minimum ~1.65 s, hides on load, failsafe at 6 s ----------
export function runPreloader() {
  const root = document.documentElement;
  const el = document.querySelector('.preloader');
  if (!root.classList.contains('is-preloading') || !el) return Promise.resolve();

  const start = performance.now();
  const MIN = 1650;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.classList.add('is-leaving');
      setTimeout(() => {
        root.classList.remove('is-preloading');
        try { sessionStorage.setItem('dpsm-preloader', '1'); } catch (e) { /* private mode */ }
        resolve();
      }, 700);
    };
    const afterLoad = () => setTimeout(finish, Math.max(0, MIN - (performance.now() - start)));
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, { once: true });
    setTimeout(finish, 6000);
  });
}

// ---------- GSAP choreography ----------
export function initMotion(introDelayPromise) {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger || reduceMotion()) return;
  gsap.registerPlugin(ScrollTrigger);
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const desktop = window.matchMedia('(min-width: 1024px)').matches;

  // Hero: layered entrance, then gentle depth on scroll
  const hero = q('.hero');
  if (hero) {
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.1 } });
    tl.fromTo(q('.hero__media', hero), { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath' })
      .from(q('.hero__little', hero), { y: 24, opacity: 0, duration: 0.9 }, '<0.3')
      .from(q('.hero__big', hero), { y: 40, opacity: 0 }, '<0.15')
      .fromTo(qa('.hero .doodle--squiggle, .hero__swirl, .hero__sparks, .hero__plane', hero), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, stagger: 0.12, ease: 'power2.inOut' }, '-=0.5')
      // The lede stays visible from first paint: it is the LCP element.
      .from(q('.hero__actions', hero), { y: 18, opacity: 0, duration: 0.9 }, '<')
      .from(qa('.hero__questions li', hero), { y: 14, opacity: 0, stagger: 0.22, duration: 0.7 }, '-=0.6');
    tl.progress(0); // set start states before the preloader lifts
    Promise.resolve(introDelayPromise).then(() => tl.play());

  }

  // Our School: the four values assemble into the emblem's shield
  const pillars = qa('.pillar');
  if (pillars.length) {
    const from = [[-36, -36], [36, -36], [-36, 36], [36, 36]];
    gsap.from(pillars, {
      x: (i) => from[i % 4][0],
      y: (i) => from[i % 4][1],
      opacity: 0,
      duration: 1,
      ease: 'expo.out',
      stagger: 0.08,
      scrollTrigger: { trigger: '.pillars', start: 'top 80%', once: true },
    });
  }

  // Learning journey (signature): the path draws with the scroll, stages rise along it
  const journey = q('[data-journey]');
  if (journey) {
    const line = q('.journey__line', journey);
    if (desktop && line) {
      gsap.fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: journey, start: 'top 75%', end: 'bottom 70%', scrub: 0.6 },
      });
    }
    gsap.from(qa('.stage', journey), {
      y: desktop ? 70 : 30,
      opacity: 0,
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.16,
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: journey, start: 'top 70%', once: true },
    });
  }

  // A day at Millennium (peak): photographs are revealed from below like a page turning
  qa('.chapter').forEach((chapter) => {
    gsap.fromTo(q('.chapter__photo--main', chapter), { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 1.3,
      ease: 'expo.inOut',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: chapter, start: 'top 72%', once: true },
    });
    gsap.from(q('.chapter__word', chapter), {
      yPercent: 40,
      opacity: 0,
      duration: 1,
      ease: 'expo.out',
      scrollTrigger: { trigger: chapter, start: 'top 78%', once: true },
    });
    gsap.fromTo(q('.chapter__photo--detail', chapter), { yPercent: 18 }, {
      yPercent: -12,
      ease: 'none',
      scrollTrigger: { trigger: chapter, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Campus: photographs settle into their frames
  qa('.spaces img').forEach((img) => {
    gsap.fromTo(img, { scale: 1.16 }, {
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: img.closest('figure'), start: 'top bottom', end: 'center center', scrub: true },
    });
  });

  // Gallery: tiles are dealt into the mosaic
  const tiles = qa('.gallery__item');
  if (tiles.length) {
    gsap.from(tiles, {
      scale: 0.88,
      opacity: 0,
      duration: 0.9,
      ease: 'expo.out',
      stagger: { each: 0.07, from: 'start' },
      scrollTrigger: { trigger: '.gallery__grid', start: 'top 80%', once: true },
    });
  }

  // Admissions: the four steps tick in
  const steps = qa('.steps__num');
  if (steps.length) {
    gsap.from(steps, {
      scale: 0,
      duration: 0.6,
      ease: 'back.out(2)',
      stagger: 0.12,
      scrollTrigger: { trigger: '.steps', start: 'top 80%', once: true },
    });
  }

  // Keep trigger positions true when content height changes (expanders, fonts, images)
  let t;
  new ResizeObserver(() => {
    clearTimeout(t);
    t = setTimeout(() => ScrollTrigger.refresh(), 200);
  }).observe(document.body);
}
