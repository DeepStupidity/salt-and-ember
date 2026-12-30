import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Course Rail (§3, §9)
 * - Desktop (>=1024px): fixed right-edge vertical rail I..VII with ember fill + active label + Plate Stage n / 8.
 * - Mobile/Tablet (<1024px): thin 2px top progress bar.
 * - Deterministic active-section calculation works on normal scroll, fast scrollbar drag, and anchor jumps.
 */
export function initRail({ scrollToTarget } = {}) {
  const rail = document.querySelector('[data-course-rail]');
  const fillDesktop = document.querySelector('[data-rail-fill]');
  const fillMobile = document.querySelector('[data-rail-mobile-fill]');
  const stageBadge = document.querySelector('[data-rail-stage]');
  const ticks = rail ? [...rail.querySelectorAll('[data-rail-target]')] : [];
  const sections = [...document.querySelectorAll('[data-rail-section]')];

  let currentId = 'hero';

  function setActive(id) {
    if (!id || id === currentId) return;
    currentId = id;
    ticks.forEach((tick) => {
      const match = tick.dataset.railTarget === id;
      tick.classList.toggle('is-active', match);
      if (match) {
        tick.setAttribute('aria-current', 'location');
      } else {
        tick.removeAttribute('aria-current');
      }
    });
  }

  function syncRail() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (fillDesktop) gsap.set(fillDesktop, { scaleY: p });
    if (fillMobile) gsap.set(fillMobile, { scaleX: p });

    const probeY = window.innerHeight * 0.42;
    let active = sections[0]?.dataset.railSection || 'hero';
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY) {
        active = sec.dataset.railSection || active;
      }
    }
    // If scrolled right to the bottom, always activate Visit (VII)
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      active = sections[sections.length - 1]?.dataset.railSection || active;
    }
    setActive(active);
  }

  ScrollTrigger.create({
    trigger: document.documentElement,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: syncRail,
  });

  window.addEventListener('scroll', syncRail, { passive: true });
  syncRail();

  // Click ticks to smooth scroll
  ticks.forEach((tick) => {
    tick.addEventListener('click', (e) => {
      const href = tick.getAttribute('href');
      if (href && href.startsWith('#') && typeof scrollToTarget === 'function') {
        e.preventDefault();
        scrollToTarget(href);
      }
    });
  });

  function setPlateStage(stageNum, visible) {
    if (!stageBadge) return;
    stageBadge.textContent = `Stage ${stageNum} / 8`;
    stageBadge.classList.toggle('is-visible', Boolean(visible));
  }

  return { setActive, setPlateStage, syncRail };
}
