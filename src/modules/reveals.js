import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Editorial scroll reveals (transform, opacity, clip-path ONLY — §3, §9)
 * - Story line-by-line reveal
 * - Media clip-path reveals (Story, Chef, The Room asymmetric grid)
 * - Chef quote scroll-linked word highlight (ash -> bone)
 */
export function initReveals({ reducedMotion = false } = {}) {
  if (reducedMotion) return;

  // 1. Story paragraph line-by-line reveal
  const storyLead = document.querySelector('[data-reveal-lines]');
  if (storyLead) {
    const lines = [...storyLead.querySelectorAll('.story__line')];
    if (lines.length) {
      gsap.set(lines, { opacity: 0, y: 22 });
      gsap.to(lines, {
        opacity: 1,
        y: 0,
        duration: 0.75,
        stagger: 0.14,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: storyLead,
          start: 'top 82%',
          once: true,
        },
      });
    }
  }

  // 2. Story & Chef portrait soft reveals
  document.querySelectorAll('[data-reveal-media]').forEach((el) => {
    gsap.set(el, { opacity: 0, y: 24 });
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 85%',
        once: true,
      },
    });
  });

  // 3. The Room asymmetric 5-image clip-path wipe (§3)
  document.querySelectorAll('[data-reveal-clip]').forEach((el, idx) => {
    const media = el.querySelector('.room__media') || el;
    gsap.set(media, { clipPath: 'inset(14% 0% 0% 0%)', opacity: 0.15 });
    gsap.to(media, {
      clipPath: 'inset(0% 0% 0% 0%)',
      opacity: 1,
      duration: 0.95,
      delay: (idx % 2) * 0.08,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 86%',
        once: true,
      },
    });
  });

  // 4. Chef Quote: portrait slow scale settle (1.07 -> 1.0) & scroll-linked word highlight (§3)
  const quoteSection = document.querySelector('[data-quote-section]');
  const quotePortrait = document.querySelector('[data-quote-portrait]');
  if (quoteSection && quotePortrait) {
    gsap.fromTo(
      quotePortrait,
      { scale: 1.07 },
      {
        scale: 1.0,
        ease: 'none',
        scrollTrigger: {
          trigger: quoteSection,
          start: 'top 90%',
          end: 'bottom 25%',
          scrub: true,
        },
      }
    );
  }

  const quoteEl = document.querySelector('[data-quote-words]');
  if (quoteSection && quoteEl) {
    const rawText = quoteEl.textContent?.trim() || '';
    const tokens = rawText.split(/\s+/).filter(Boolean);
    if (tokens.length > 0) {
      quoteEl.textContent = '';
      const wordSpans = tokens.map((word, idx) => {
        const span = document.createElement('span');
        span.className = 'quote__word';
        span.textContent = word;
        quoteEl.appendChild(span);
        if (idx < tokens.length - 1) {
          quoteEl.appendChild(document.createTextNode(' '));
        }
        return span;
      });

      quoteSection.classList.add('js-quote-scrub');

      ScrollTrigger.create({
        trigger: quoteSection,
        start: 'top 78%',
        end: 'bottom 48%',
        scrub: true,
        onUpdate: (self) => {
          const litCount = Math.round(self.progress * wordSpans.length);
          for (let i = 0; i < wordSpans.length; i++) {
            wordSpans[i].classList.toggle('is-lit', i < litCount);
          }
        },
      });
    }
  }
}
