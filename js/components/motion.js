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
  if (document.body.classList.contains('home-reference')) {
    // Four chapters share one row: selection follows the explicit anchor, not
    // whichever simultaneous intersection happens to be reported last.
    links.forEach((link) => link.addEventListener('click', () => setChapter(link.dataset.chapterLink)));
    const fromHash = () => {
      const match = links.find((link) => link.hash === window.location.hash);
      if (match) setChapter(match.dataset.chapterLink);
    };
    setChapter('imagine');
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return;
  }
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

  // Theme 2 (home-2.html) has its own choreography in theme-2.js.
  if (document.body.classList.contains('theme-2')) return;

  // The reference layout is a compact prospectus: reveal each group gently without
  // shifting its photo frames or keeping the reader inside a long scroll sequence.
  if (document.body.classList.contains('home-reference')) {
    Promise.resolve(introDelayPromise).then(() => {
      gsap.from('.hero__title, .hero__actions', {
        y: 18, opacity: 0, duration: 0.65, stagger: 0.1,
        ease: 'power2.out', clearProps: 'transform,opacity',
      });
    });
    qa('.pillars, .journey__stages, .day__chapters, .gallery__grid').forEach((group) => {
      gsap.from([...group.children], {
        y: 22, opacity: 0, duration: 0.65, stagger: 0.08,
        ease: 'power2.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: group, start: 'top 90%', once: true },
      });
    });
    // Signature moments kept from the design review: the hero swirl is drawn like a pen
    // stroke, and the learning-journey path draws (and undraws) with the scroll.
    const swirl = q('.hero__swirl');
    if (swirl) {
      gsap.set(swirl, { strokeDasharray: 1, strokeDashoffset: 1 });
      Promise.resolve(introDelayPromise).then(() => {
        gsap.timeline({ delay: 0.6, repeat: -1, repeatDelay: 3.5, yoyo: true })
          .to(swirl, { strokeDashoffset: 0, duration: 2.4, ease: 'power1.inOut' });
      });
    }
    const line = q('[data-journey] .journey__line');
    if (desktop && line) {
      gsap.fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: '[data-journey]', start: 'top 75%', end: 'bottom 70%', scrub: 0.6 },
      });
    }
    let refreshTimer;
    new ResizeObserver(() => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
    }).observe(document.body);
    return;
  }

  // Hero: layered entrance, then gentle depth on scroll
  const hero = q('.hero');
  if (hero) {
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.1 } });
    tl.fromTo(q('.hero__media', hero), { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath' })
      .from(q('.hero__little', hero), { y: 24, opacity: 0, duration: 0.9 }, '<0.3')
      .from(q('.hero__big', hero), { y: 40, opacity: 0 }, '<0.15')
      .fromTo(qa('.hero .doodle--squiggle, .hero__sparks, .hero__plane', hero), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, stagger: 0.12, ease: 'power2.inOut' }, '-=0.5')
      // The lede stays visible from first paint: it is the LCP element.
      .from(q('.hero__actions', hero), { y: 18, opacity: 0, duration: 0.9 }, '<')
      .from(qa('.hero__questions.is-active li', hero), { y: 14, opacity: 0, stagger: 0.22, duration: 0.7 }, '-=0.6');
    // The swirl is drawn like a pen stroke after the buttons land, then slowly erased and
    // redrawn every few seconds, so the line keeps feeling hand-made.
    const swirl = q('.hero__swirl', hero);
    if (swirl) {
      gsap.set(swirl, { strokeDasharray: 1, strokeDashoffset: 1 });
      tl.add(() => {
        gsap.timeline({ repeat: -1, repeatDelay: 3.5, yoyo: true })
          .to(swirl, { strokeDashoffset: 0, duration: 2.4, ease: 'power1.inOut' });
      }, '-=0.2');
    }
    tl.progress(0); // set start states before the preloader lifts
    Promise.resolve(introDelayPromise).then(() => tl.play());

  }

  // Our School: the four values assemble into the emblem's shield
  const pillars = qa('.pillar');
  if (pillars.length) {
    const from = [[-36, -36], [36, -36], [-36, 36], [36, 36]];
    gsap.from(pillars, {
      x: (i) => from[i % 4][0] * 2,
      y: (i) => from[i % 4][1] * 2,
      rotation: (i) => [-10, 8, 9, -7][i % 4],
      scale: 0.6,
      opacity: 0,
      duration: 0.9,
      ease: 'back.out(1.6)',
      stagger: 0.1,
      clearProps: 'transform,opacity', // hand the cards back to the CSS hover states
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
    // like photographs tossed onto a table, each landing at its own small angle
    gsap.from(tiles, {
      y: 70,
      rotation: () => gsap.utils.random(-12, 12),
      scale: 0.8,
      opacity: 0,
      duration: 0.8,
      ease: 'back.out(1.5)',
      stagger: { each: 0.08, from: 'start' },
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.gallery__grid', start: 'top 80%', once: true },
    });
  }

  // Handwritten notes write themselves in; the sparks beside headings pop and draw
  qa('.note').forEach((note) => {
    gsap.fromTo(note, { clipPath: 'inset(0% 100% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 0.9,
      ease: 'power2.inOut',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: note, start: 'top 88%', once: true },
    });
  });
  qa('.section-title .doodle--sparks, .our-school__sparks').forEach((spark) => {
    gsap.timeline({ scrollTrigger: { trigger: spark, start: 'top 85%', once: true } })
      .fromTo(spark, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' })
      .from(spark, { scale: 0.3, rotation: -40, transformOrigin: '0% 100%', duration: 0.6, ease: 'back.out(2.5)', clearProps: 'transform' }, '<');
  });

  // News and event cards drop in one after another
  const cards = qa('.news-card, .event-card');
  if (cards.length) {
    gsap.from(cards, {
      y: 50,
      rotation: (i) => (i % 2 ? 3 : -3),
      opacity: 0,
      duration: 0.8,
      ease: 'back.out(1.4)',
      stagger: 0.12,
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.news', start: 'top 80%', once: true },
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
