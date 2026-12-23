// DPS Millennium International School: homepage entry module.
// Loaded after smoothscroll.js, gsap and ScrollTrigger (all deferred, in document order).
import { initNavigation, initMobileCta } from './components/navigation.js';
import { initStageToggles, initAccordions } from './components/disclosure.js';
import { initAdaptiveCarousels } from './components/adaptive-carousel.js';
import { initJourneyPath } from './components/journey.js';
import { initHeroSlider } from './components/hero-slider.js';
import { initChapters, runPreloader, initMotion } from './components/motion.js';
import { initEnquiryForm } from './components/enquiry-form.js';
import { initLightbox } from './components/lightbox.js';

// ponytail: Lenis 1.3.27 (inside the approved SmoothScroll 2.0.0, left byte-identical) never
// completes a glide to a target ending in exactly .5px: its finish check compares rounded values
// while the eased value stays just below the target. onComplete then never runs, so anchor links
// never move focus. Rounding the target here fixes it; remove once the library master is fixed.
const LenisProto = window.Lenis && window.Lenis.prototype;
if (LenisProto && !LenisProto.scrollTo.dpsRounded) {
  const scrollTo = LenisProto.scrollTo;
  LenisProto.scrollTo = function roundedScrollTo(target, options) {
    return scrollTo.call(this, typeof target === 'number' ? Math.round(target) : target, options);
  };
  LenisProto.scrollTo.dpsRounded = true;
}

const safely = (name, fn) => {
  try { fn(); } catch (error) { console.error(`[${name}]`, error); }
};

const preloaderDone = runPreloader();

safely('navigation', initNavigation);
safely('mobile-cta', initMobileCta);
safely('stages', () => initStageToggles());
safely('accordions', () => initAccordions());
safely('carousels', () => initAdaptiveCarousels());
safely('chapters', initChapters);
safely('journey', initJourneyPath);
safely('enquiry-form', () => initEnquiryForm(document.querySelector('[data-enquiry-form]')));
safely('lightbox', () => initLightbox(document.querySelector('[data-gallery]'), document.querySelector('[data-lightbox]')));
safely('motion', () => initMotion(preloaderDone));
if (document.body.classList.contains('theme-2')) {
  import('./components/theme-2.js').then((theme) => theme.initTheme2()).catch((error) => console.error('[theme-2]', error));
}
initHeroSlider(preloaderDone).catch((error) => console.error('[hero-slider]', error));

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
