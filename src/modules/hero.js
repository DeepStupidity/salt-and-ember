import gsap from 'gsap';

/**
 * Section 1: Hero load scale (1.08 -> 1.0) & subtle scroll parallax (transform only, §3, §9)
 */
export function initHero({ reducedMotion = false } = {}) {
  const hero = document.querySelector('#hero');
  const img = document.querySelector('[data-hero-img]');
  if (!hero || !img || reducedMotion) return;

  // Slow settle scale on load
  gsap.fromTo(
    img,
    { scale: 1.08 },
    {
      scale: 1.0,
      duration: 1.8,
      ease: 'power2.out',
      overwrite: 'auto',
    }
  );

  // Subtle vertical parallax on scroll
  gsap.to(img, {
    yPercent: 12,
    ease: 'none',
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
  });
}
