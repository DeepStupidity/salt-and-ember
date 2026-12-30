import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initNav } from './modules/nav.js';
import { initHero } from './modules/hero.js';
import { initPlate } from './modules/plate.js';
import { initReveals } from './modules/reveals.js';
import { initRail } from './modules/rail.js';
import { initMenu } from './modules/menu.js';
import { initLightbox } from './modules/lightbox.js';
import { initForm } from './modules/form.js';

document.documentElement.classList.add('js');

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Lenis smooth scrolling connected to ScrollTrigger (off when prefers-reduced-motion)
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.5,
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);
  window.__saltLenis = lenis;
}

function scrollToTarget(selector) {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!el) return;
  const navOffset = selector === '#hero' || selector === '#plate' ? 0 : -64;

  if (lenis) {
    lenis.scrollTo(el, { offset: navOffset, duration: 1.1 });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + navOffset;
    window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

// Intercept in-page anchor links for Lenis + pinned offset accuracy (§9)
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  if (link.hasAttribute('data-drawer-link') || link.hasAttribute('data-rail-target')) return;
  link.addEventListener('click', (e) => {
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    if (href === '#main') return; // preserve native skip-link focus jump
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(href);
    history.pushState(null, '', href);
  });
});

// Initialize modules in visual order so ScrollTrigger pin spacing computes top-down
initNav({
  scrollToTarget,
  onMenuToggle: (open) => {
    if (!lenis) return;
    if (open) lenis.stop();
    else lenis.start();
  },
});

initHero({ reducedMotion });

let railApi = null;
initPlate({
  reducedMotion,
  onStageChange: (stage, visible) => {
    railApi?.setPlateStage(stage, visible);
  },
});

initMenu();
initLightbox({
  onToggle: (open) => {
    if (!lenis) return;
    if (open) lenis.stop();
    else lenis.start();
  },
});
initForm();
initReveals({ reducedMotion });
railApi = initRail({ scrollToTarget });

// Refresh ScrollTrigger after fonts settle & on debounced resize/orientationchange (§9)
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

let resizeTimer;
const onResize = () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 180);
};
window.addEventListener('resize', onResize, { passive: true });
window.addEventListener('orientationchange', onResize, { passive: true });
