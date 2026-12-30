/**
 * Section 5: Native <dialog closedby="any"> Full-Bleed Gallery Lightbox
 * - Uses native showModal() / close() without role="dialog", aria-modal, focus trap, or body overflow lock.
 * - Includes Prev/Next controls, ArrowLeft/ArrowRight navigation, index readout (01 / 05),
 *   pointerdown/pointerup light-dismiss fallback when !('closedBy' in HTMLDialogElement.prototype),
 *   and Lenis pause/resume hooks.
 */
export function initLightbox({ onToggle } = {}) {
  const dialog = document.querySelector('[data-room-lightbox]');
  const triggers = [...document.querySelectorAll('[data-room-open]')];
  if (!dialog || !triggers.length) return null;

  const imgEl = dialog.querySelector('[data-lightbox-img]');
  const indexEl = dialog.querySelector('[data-lightbox-index]');
  const captionEl = dialog.querySelector('[data-lightbox-caption]');
  const detailEl = dialog.querySelector('[data-lightbox-detail]');
  const prevBtn = dialog.querySelector('[data-lightbox-prev]');
  const nextBtn = dialog.querySelector('[data-lightbox-next]');
  const closeBtn = dialog.querySelector('[data-lightbox-close]');

  const slides = triggers.map((trigger) => {
    const figure = trigger.closest('figure');
    const thumb = trigger.querySelector('img');
    const captionSpans = figure ? [...figure.querySelectorAll('.room__caption span')] : [];
    const baseSrc = thumb?.getAttribute('src') || '';
    const hiResSrc = baseSrc.includes('-1280.') ? baseSrc.replace('-1280.', '-1920.') : baseSrc;
    return {
      src: hiResSrc,
      fallbackSrc: baseSrc,
      alt: thumb?.getAttribute('alt') || '',
      caption: captionSpans[0]?.textContent?.trim() || '',
      detail: captionSpans[1]?.textContent?.trim() || '',
    };
  });

  let currentIdx = 0;

  function renderSlide(idx) {
    currentIdx = ((idx % slides.length) + slides.length) % slides.length;
    const slide = slides[currentIdx];
    if (imgEl) {
      imgEl.onerror = () => {
        if (slide.fallbackSrc && imgEl.getAttribute('src') !== slide.fallbackSrc) {
          imgEl.src = slide.fallbackSrc;
        }
      };
      imgEl.src = slide.src;
      imgEl.alt = slide.alt;
    }
    if (indexEl) {
      indexEl.textContent = `${String(currentIdx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    }
    if (captionEl) captionEl.textContent = slide.caption;
    if (detailEl) detailEl.textContent = slide.detail;
  }

  function openAt(idx) {
    renderSlide(idx);
    if (!dialog.open) {
      dialog.showModal();
      if (typeof onToggle === 'function') onToggle(true);
    }
  }

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.roomOpen);
      openAt(Number.isInteger(idx) ? idx : 0);
    });
  });

  prevBtn?.addEventListener('click', () => renderSlide(currentIdx - 1));
  nextBtn?.addEventListener('click', () => renderSlide(currentIdx + 1));
  closeBtn?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      renderSlide(currentIdx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      renderSlide(currentIdx + 1);
    }
  });

  dialog.addEventListener('close', () => {
    if (typeof onToggle === 'function') onToggle(false);
  });

  // Progressive fallback for browsers without native `closedby="any"` support
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pointerDownOnBackdrop = false;
    dialog.addEventListener('pointerdown', (e) => {
      pointerDownOnBackdrop = e.target === dialog;
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pointerDownOnBackdrop && e.target === dialog) {
        dialog.close();
      }
      pointerDownOnBackdrop = false;
    });
  }

  return { openAt };
}
