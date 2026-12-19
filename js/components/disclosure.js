// Learning-stage expanders (independent) and the FAQ accordion (one open at a time).

const setExpanded = (button, open) => {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded', String(open));
  if (panel) panel.hidden = !open;
};

export function initStageToggles(root = document) {
  root.querySelectorAll('.stage__toggle').forEach((button) => {
    button.addEventListener('click', () => {
      setExpanded(button, button.getAttribute('aria-expanded') !== 'true');
    });
  });
}

export function initAccordions(root = document) {
  root.querySelectorAll('[data-accordion]').forEach((accordion) => {
    const buttons = [...accordion.querySelectorAll('.accordion__heading button')];
    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const open = button.getAttribute('aria-expanded') !== 'true';
        buttons.forEach((other) => other !== button && setExpanded(other, false));
        setExpanded(button, open);
      });
    });
  });

  // Links to a FAQ item (#faq-fees) open that item, including repeat clicks on the same hash.
  const openItem = (hash) => {
    let id = '';
    try { id = decodeURIComponent((hash || '').slice(1)); } catch { /* malformed hash */ }
    const item = id ? document.getElementById(id) : null;
    if (!item?.classList.contains('accordion__item')) return;
    const button = item.querySelector('.accordion__heading button');
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
  };
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#faq-"]');
    if (link) openItem(link.getAttribute('href'));
  });
  openItem(location.hash);
}
