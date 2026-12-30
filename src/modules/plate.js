import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Detect AVIF decoding support once so deferred preloads pick AVIF when available.
 */
function supportsAvif() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width === 1);
    img.onerror = () => resolve(false);
    img.src =
      'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfJJB8+8k=';
  });
}

/**
 * Phase 3: The Plate pinned 8-stage scrub sequence (§5)
 * - No-JS & prefers-reduced-motion: keeps default stacked recipe-card layout.
 * - Desktop: pinned +=500%, 40/60 split. Mobile (<768px): pinned +=400%, stacked image/caption.
 * - Crossfades: 60% hold + 40% blend per stage; slow scale 1.0->1.06, slight zoom-out on stage 8.
 * - Preloads frames 02..08 via IntersectionObserver within 1 viewport; never flashes blank frames.
 */
export function initPlate({ reducedMotion = false, onStageChange = null } = {}) {
  const section = document.querySelector('[data-plate-section]');
  const pinEl = document.querySelector('[data-plate-pin]');
  if (!section || !pinEl) return null;

  // Respect prefers-reduced-motion: keep vertical stacked cards, no pinning
  if (reducedMotion) {
    return null;
  }

  document.documentElement.classList.add('js-plate');

  const frameEls = [...pinEl.querySelectorAll('[data-plate-frame]')];
  const captionEls = [...pinEl.querySelectorAll('[data-plate-caption]')];
  const stepBtns = [...pinEl.querySelectorAll('[data-plate-jump]')];
  const stackEl = pinEl.querySelector('[data-plate-stack]');
  const counterEl = pinEl.querySelector('[data-plate-counter]');
  const progressEl = pinEl.querySelector('[data-plate-progress]');

  if (frameEls.length !== 8 || !stackEl) return null;

  // Track loaded state per frame; frame 0 is eager
  const loadedFrames = new Array(8).fill(false);
  loadedFrames[0] = true;

  // Set explicit stacking order so upper frames crossfade cleanly over lower opaque frames
  frameEls.forEach((el, idx) => {
    el.style.zIndex = String(idx + 1);
    gsap.set(el, { opacity: idx === 0 ? 1 : 0 });
  });

  // Preload frames 02..08 when section is within 1 viewport
  let preloadStarted = false;
  async function preloadDeferredFrames() {
    if (preloadStarted) return;
    preloadStarted = true;

    const useAvif = await supportsAvif();
    const isSmall = window.innerWidth <= 640;
    let remaining = frameEls.length - 1;

    frameEls.forEach((frameEl, idx) => {
      if (idx === 0) return;
      const rawUrl = useAvif ? frameEl.dataset.srcAvif : frameEl.dataset.srcWebp;
      if (!rawUrl) return;
      const url = isSmall ? rawUrl.replace('-1280.', '-640.') : rawUrl;
      const imgEl = frameEl.querySelector('img');
      const loader = new Image();

      const markReady = () => {
        if (imgEl) imgEl.src = url;
        loadedFrames[idx] = true;
        frameEl.dataset.loaded = 'true';
        remaining -= 1;
        if (remaining <= 0) {
          ScrollTrigger.refresh();
        }
      };

      loader.onload = markReady;
      loader.onerror = () => {
        // Fallback to webp if avif fails
        if (useAvif && frameEl.dataset.srcWebp && imgEl) {
          imgEl.src = frameEl.dataset.srcWebp;
        }
        loadedFrames[idx] = true;
        remaining -= 1;
        if (remaining <= 0) ScrollTrigger.refresh();
      };
      loader.src = url;
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preloadDeferredFrames();
          io.disconnect();
        }
      },
      { rootMargin: '100% 0px 100% 0px' }
    );
    io.observe(section);
  } else {
    preloadDeferredFrames();
  }

  let currentStage = 0;
  let isInPlate = false;
  let activeTrigger = null;

  function syncStepButtons(activeIdx) {
    stepBtns.forEach((btn, idx) => {
      const match = idx === activeIdx;
      btn.classList.toggle('is-active', match);
      if (match) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  }

  function setActiveCaption(nextIdx) {
    if (nextIdx === currentStage) return;
    const prevIdx = currentStage;
    const dir = nextIdx > prevIdx ? 1 : -1;
    currentStage = nextIdx;

    const prevEl = captionEls[prevIdx];
    const nextEl = captionEls[nextIdx];

    if (prevEl) {
      prevEl.classList.remove('is-active');
      gsap.killTweensOf(prevEl);
      gsap.to(prevEl, {
        opacity: 0,
        y: dir * -14,
        duration: 0.24,
        ease: 'power2.in',
        overwrite: true,
      });
    }

    if (nextEl) {
      nextEl.classList.add('is-active');
      gsap.killTweensOf(nextEl);
      gsap.fromTo(
        nextEl,
        { opacity: 0, y: dir * 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          ease: 'power2.out',
          overwrite: true,
        }
      );
    }

    if (counterEl) {
      counterEl.textContent = `Stage ${nextIdx + 1} / 8`;
    }

    syncStepButtons(nextIdx);

    if (typeof onStageChange === 'function') {
      onStageChange(nextIdx + 1, isInPlate);
    }
  }

  // Initialize caption 0 & step buttons cleanly
  captionEls.forEach((el, idx) => {
    gsap.set(el, { opacity: idx === 0 ? 1 : 0, y: idx === 0 ? 0 : 18 });
    el.classList.toggle('is-active', idx === 0);
  });
  syncStepButtons(0);

  // Interactive 8-step stage jump controls (desktop & mobile)
  stepBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.plateJump);
      if (!Number.isInteger(idx) || idx < 0 || idx > 7 || !activeTrigger) return;
      preloadDeferredFrames();
      const progress = Math.min(0.995, Math.max(0.005, (idx + 0.15) / 7.6));
      const targetY = activeTrigger.start + progress * (activeTrigger.end - activeTrigger.start);
      if (window.__saltLenis) {
        window.__saltLenis.scrollTo(targetY, { duration: 0.75 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    });
  });

  // Build responsive pinned ScrollTrigger via gsap.matchMedia
  const mm = gsap.matchMedia();

  function buildTimeline(scrollDistance) {
    const TOTAL = 7.6; // 7 transitions (0.6 hold + 0.4 fade) + 0.6 final settle hold

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: pinEl,
        start: 'top top',
        end: scrollDistance,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          isInPlate = self.isActive;
          if (typeof onStageChange === 'function') {
            onStageChange(currentStage + 1, isInPlate);
          }
        },
        onUpdate: (self) => {
          // Ensure deferred images start loading if user jumped straight here via anchor
          if (!preloadStarted && self.progress > 0) preloadDeferredFrames();

          const t = self.progress * TOTAL;
          const stageIdx = Math.min(7, Math.max(0, Math.floor((t + 0.2) / 1.0)));
          setActiveCaption(stageIdx);

          // Guard against revealing any frame before it has finished decoding
          for (let i = 1; i < frameEls.length; i++) {
            if (!loadedFrames[i]) {
              frameEls[i].style.visibility = 'hidden';
            } else if (frameEls[i].style.visibility === 'hidden') {
              frameEls[i].style.visibility = 'visible';
            }
          }
        },
      },
    });

    // Crossfades: 60% hold, 40% blend per segment
    for (let i = 1; i < frameEls.length; i++) {
      const fadeStart = (i - 1) + 0.6;
      tl.fromTo(
        frameEls[i],
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: 'power1.inOut' },
        fadeStart
      );
    }

    // Slow scale 1.0 -> 1.06 across stages 1..7, then gentle zoom-out on stage 8 (§5)
    tl.fromTo(stackEl, { scale: 1.0 }, { scale: 1.06, duration: 6.6, ease: 'none' }, 0);
    tl.to(stackEl, { scale: 0.985, duration: 1.0, ease: 'power1.out' }, 6.6);

    // Thin horizontal progress line under the plate
    if (progressEl) {
      tl.fromTo(progressEl, { scaleX: 0 }, { scaleX: 1, duration: TOTAL, ease: 'none' }, 0);
    }

    activeTrigger = tl.scrollTrigger;
    return tl;
  }

  mm.add('(min-width: 768px)', () => {
    buildTimeline('+=500%');
    return () => {
      activeTrigger = null;
    };
  });

  mm.add('(max-width: 767px)', () => {
    buildTimeline('+=400%');
    return () => {
      activeTrigger = null;
    };
  });

  return {
    getCurrentStage: () => currentStage + 1,
    preload: preloadDeferredFrames,
  };
}
