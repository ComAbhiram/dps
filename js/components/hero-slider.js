// Hero slideshow: Swiper (Document 17, Section 3) with a fade between photographs, one set of
// children's questions per slide, dots and a pause button (WCAG 2.2.2). The first slide is plain
// HTML, so the hero is complete before Swiper loads and without JavaScript.
import { loadSwiper } from './adaptive-carousel.js';

const DELAY = 6000;

export async function initHeroSlider(ready = Promise.resolve()) {
  const el = document.querySelector('[data-hero-slider]');
  if (!el || el.querySelectorAll('.swiper-slide').length < 2) return;
  const notes = [...document.querySelectorAll('[data-hero-notes]')];
  const controls = document.querySelector('[data-hero-controls]');
  const dots = controls?.querySelector('[data-hero-dots]');
  const pause = controls?.querySelector('[data-hero-pause]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const Swiper = await loadSwiper().catch(() => null);
  if (!Swiper) return; // first slide stays as a still hero
  await ready;

  const total = el.querySelectorAll('.swiper-slide').length;
  const dotButtons = Array.from({ length: total }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show photograph ${i + 1} of ${total}`);
    dots?.append(b);
    return b;
  });

  const swiper = new Swiper(el, {
    effect: 'fade',
    fadeEffect: { crossFade: true },
    loop: true,
    speed: reduce ? 0 : 900,
    allowTouchMove: true,
    // reduced motion starts paused (setPaused below); Play still works because autoplay is configured
    autoplay: { delay: DELAY, disableOnInteraction: false },
    a11y: { enabled: true, slideRole: 'group' },
  });

  const sync = () => {
    const i = swiper.realIndex;
    notes.forEach((n, k) => {
      n.classList.toggle('is-active', k === i);
      n.toggleAttribute('aria-hidden', k !== i);
    });
    dotButtons.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  };
  swiper.on('slideChange', sync);
  sync();

  dotButtons.forEach((b, k) => b.addEventListener('click', () => swiper.slideToLoop(k)));

  // Pause: the button (persistent), hovering or keyboard focus inside the hero (temporary).
  let paused = reduce;
  const setPaused = (value) => {
    paused = value;
    pause?.setAttribute('aria-pressed', String(value));
    pause?.querySelector('.visually-hidden')?.replaceChildren(value ? 'Play slideshow' : 'Pause slideshow');
    if (!swiper.autoplay) return;
    if (value) swiper.autoplay.stop(); else swiper.autoplay.start();
  };
  setPaused(paused);
  pause?.addEventListener('click', () => setPaused(!paused));
  const hero = el.closest('.hero');
  const hold = () => { if (!paused && swiper.autoplay?.running) swiper.autoplay.pause(); };
  const release = () => { if (!paused && swiper.autoplay) swiper.autoplay.resume(); };
  hero.addEventListener('mouseenter', hold);
  hero.addEventListener('mouseleave', release);
  hero.addEventListener('focusin', hold);
  hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) release(); });

  if (controls) controls.hidden = false;
}
