const initializedGalleries = new WeakSet();
const initializedDialogs = new WeakSet();

export function initLightbox(galleryEl, dialogEl) {
  if (!galleryEl || !dialogEl || initializedGalleries.has(galleryEl)
    || initializedDialogs.has(dialogEl)) return;
  const buttons = [...galleryEl.querySelectorAll('button.gallery__open[data-full]')];
  if (!buttons.length) return;
  const doc = dialogEl.ownerDocument;
  const supported = typeof dialogEl.showModal === 'function';
  const image = dialogEl.querySelector('.lightbox__img');
  const caption = dialogEl.querySelector('.lightbox__caption');
  const close = dialogEl.querySelector('.lightbox__close');
  const prev = dialogEl.querySelector('.lightbox__nav--prev');
  const next = dialogEl.querySelector('.lightbox__nav--next');
  if (supported && (!image || !caption || !close || !prev || !next)) return;
  let index = 0;
  let opener = null;
  let ownsLock = false;
  const render = (position) => {
    index = (position + buttons.length) % buttons.length;
    const button = buttons[index];
    image.src = button.dataset.full;
    image.alt = button.querySelector('img')?.alt ?? '';
    caption.textContent = `${button.dataset.caption ?? ''} (${index + 1} of ${buttons.length})`;
  };
  galleryEl.addEventListener('click', (event) => {
    const button = event.target.closest?.('button.gallery__open[data-full]');
    const position = buttons.indexOf(button);
    if (position < 0) return;
    event.preventDefault();
    if (!supported) {
      doc.defaultView.location.assign(button.dataset.full);
      return;
    }
    opener = button;
    render(position);
    if (!dialogEl.open) {
      dialogEl.showModal();
      ownsLock = !doc.documentElement.classList.contains('is-locked');
      doc.documentElement.classList.add('is-locked');
    }
    close.focus();
  });
  if (supported) {
    close.addEventListener('click', () => dialogEl.close());
    prev.addEventListener('click', () => render(index - 1));
    next.addEventListener('click', () => render(index + 1));
    dialogEl.addEventListener('keydown', (event) => {
      if (!dialogEl.open || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        render(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    // Native dialog handles Escape and keeps keyboard focus inside the modal.
    dialogEl.addEventListener('click', (event) => {
      if (event.target === dialogEl) dialogEl.close();
    });
    dialogEl.addEventListener('close', () => {
      if (dialogEl.open) return;
      if (ownsLock) doc.documentElement.classList.remove('is-locked');
      ownsLock = false;
      opener?.focus();
    });
  }
  initializedGalleries.add(galleryEl);
  initializedDialogs.add(dialogEl);
}
