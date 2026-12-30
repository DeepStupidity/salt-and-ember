import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initPlate } from './modules/plate.js';

document.documentElement.classList.add('js');

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

initPlate({ reducedMotion });

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
