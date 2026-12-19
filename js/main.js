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
initHeroSlider(preloaderDone).catch((error) => console.error('[hero-slider]', error));

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
