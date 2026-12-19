// Header behaviour: scrolled state, dropdowns (click and keyboard, hover on fine pointers),
// mobile drawer and the mobile sticky admissions CTA.

const NAV_DESKTOP = window.matchMedia('(min-width: 1180px)');

export function initNavigation() {
  const root = document.documentElement;
  const header = document.querySelector('[data-header]');
  const nav = document.getElementById('primary-nav');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  if (!header || !nav) return;

  // Scrolled state for the masthead shadow; the header hides while scrolling down and
  // returns on any scroll up. It stays put while a menu is open or focus is inside it.
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    const busy = root.classList.contains('menu-open') || header.querySelector(':focus-visible') || nav.querySelector('.is-open');
    if (y < header.offsetHeight || busy || y < lastY - 4) header.classList.remove('is-hidden');
    else if (y > lastY + 4) header.classList.add('is-hidden');
    if (Math.abs(y - lastY) > 4) lastY = y;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  // Dropdowns
  const items = [...nav.querySelectorAll('.has-sub')];
  const setOpen = (item, open) => {
    item.classList.toggle('is-open', open);
    item.querySelector('.primary-nav__toggle')?.setAttribute('aria-expanded', String(open));
  };
  const closeAll = (except) => items.forEach((item) => item !== except && setOpen(item, false));

  items.forEach((item) => {
    const toggle = item.querySelector('.primary-nav__toggle');
    toggle.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      if (NAV_DESKTOP.matches) closeAll(item);
      setOpen(item, open);
    });
    let leaveTimer;
    item.addEventListener('pointerenter', (e) => {
      if (!NAV_DESKTOP.matches || e.pointerType !== 'mouse') return;
      clearTimeout(leaveTimer);
      closeAll(item);
      setOpen(item, true);
    });
    item.addEventListener('pointerleave', (e) => {
      if (!NAV_DESKTOP.matches || e.pointerType !== 'mouse') return;
      leaveTimer = setTimeout(() => setOpen(item, false), 180);
    });
    item.addEventListener('focusout', (e) => {
      if (NAV_DESKTOP.matches && !item.contains(e.relatedTarget)) setOpen(item, false);
    });
  });

  document.addEventListener('click', (e) => {
    if (NAV_DESKTOP.matches && !nav.contains(e.target)) closeAll();
  });

  // Mobile drawer
  const setMenu = (open) => {
    if (!menuToggle) return;
    if (open) root.style.setProperty('--drawer-top', `${header.getBoundingClientRect().bottom}px`);
    root.classList.toggle('menu-open', open);
    root.classList.toggle('is-locked', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    if (open) nav.querySelector('a, button')?.focus();
  };

  menuToggle?.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openItem = items.find((item) => item.classList.contains('is-open'));
    if (openItem) {
      setOpen(openItem, false);
      openItem.querySelector('.primary-nav__toggle').focus();
    } else if (root.classList.contains('menu-open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });

  // Following any in-page link closes menus
  nav.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    closeAll();
    setMenu(false);
  });

  // Leaving the mobile layout resets the drawer
  NAV_DESKTOP.addEventListener('change', () => { setMenu(false); closeAll(); });

  // Keep focus inside the open drawer (Tab wraps between toggle and the last link)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !root.classList.contains('menu-open')) return;
    const focusables = [menuToggle, ...nav.querySelectorAll('a, button')].filter((el) => el.offsetParent !== null);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

export function initMobileCta() {
  const bar = document.querySelector('[data-mobile-cta]');
  const hero = document.querySelector('.hero');
  const admissions = document.getElementById('admissions');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;

  let pastHero = false;
  let inAdmissions = false;
  const update = () => bar.classList.toggle('is-visible', pastHero && !inAdmissions);

  new IntersectionObserver(([entry]) => {
    pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    update();
  }).observe(hero);

  if (admissions) {
    new IntersectionObserver(([entry]) => { inAdmissions = entry.isIntersecting; update(); }, { rootMargin: '0px 0px -30% 0px' }).observe(admissions);
  }
}
