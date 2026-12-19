// Capacity-based carousel (Doc 07, Section 21.5-21.6): a card set stays a static grid while
// every card fits the measured container; Swiper is loaded and activated only when the
// number of cards exceeds the capacity at the current width. No hardcoded card counts.
//   capacity = floor((containerWidth + gap) / (cardMin + gap)) * rows
//   cardMin comes from data-card-min (px); rows from the CSS custom property --carousel-rows.

const GAP = 20;
let swiperLoader;

export const loadSwiper = () => {
  swiperLoader ??= new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'assets/js/vendor/swiper-bundle.min.css';
    document.head.append(css);
    const script = document.createElement('script');
    script.src = 'assets/js/vendor/swiper-bundle.min.js';
    script.onload = () => resolve(window.Swiper);
    script.onerror = reject;
    document.head.append(script);
  });
  return swiperLoader;
};

export function capacityFor(width, cardMin, rows, gap = GAP) {
  const perRow = Math.max(1, Math.floor((width + gap) / (cardMin + gap)));
  return perRow * Math.max(1, rows);
}

function setup(container) {
  const swiperEl = container.querySelector('.swiper');
  const slides = () => swiperEl.querySelectorAll('.swiper-slide');
  const controls = container.querySelector('.carousel-controls');
  const cardMin = Number(container.dataset.cardMin) || 280;
  let instance = null;
  let loading = false;

  const evaluate = async () => {
    if (loading) return; // one Swiper load at a time; the next resize re-evaluates
    const rows = parseInt(getComputedStyle(container).getPropertyValue('--carousel-rows'), 10) || 1;
    const capacity = capacityFor(container.clientWidth, cardMin, rows);
    const needed = slides().length > capacity;

    if (needed && !instance) {
      loading = true;
      const Swiper = await loadSwiper().catch(() => null);
      loading = false;
      if (!Swiper) return; // grid stays usable if the library fails
      if (instance) return;
      container.classList.add('is-carousel');
      controls.hidden = false;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      instance = new Swiper(swiperEl, {
        slidesPerView: 'auto',
        spaceBetween: GAP,
        speed: reduce ? 0 : 450,
        grabCursor: true,
        watchOverflow: true,
        mousewheel: { forceToAxis: true },
        keyboard: { enabled: true, onlyInViewport: true },
        navigation: { prevEl: controls.querySelector('.carousel-btn--prev'), nextEl: controls.querySelector('.carousel-btn--next') },
        a11y: { enabled: true },
        breakpoints: { 0: { slidesPerView: 1.1 }, 768: { slidesPerView: Math.max(1, capacity) } },
      });
    } else if (!needed && instance) {
      instance.destroy(true, true);
      instance = null;
      container.classList.remove('is-carousel');
      controls.hidden = true;
    }
  };

  new ResizeObserver(() => evaluate()).observe(container);
}

export function initAdaptiveCarousels(root = document) {
  if (!('ResizeObserver' in window)) return;
  root.querySelectorAll('[data-adaptive-carousel]').forEach(setup);
}
