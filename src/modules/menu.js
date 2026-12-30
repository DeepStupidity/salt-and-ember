import { ScrollTrigger } from 'gsap/ScrollTrigger';
import menuData from '../data/menu.json';

/**
 * Section 4: Accessible ARIA tabs (desktop) + stacked groups (mobile) + rotating dish image (§3, §9)
 * Roving tabindex with ArrowLeft / ArrowRight / Home / End keyboard navigation.
 */
export function initMenu() {
  const section = document.querySelector('[data-menu-section]');
  if (!section) return null;

  const tabs = [...section.querySelectorAll('[data-menu-tab]')];
  const panels = [...section.querySelectorAll('[data-menu-panel]')];
  const photos = [...section.querySelectorAll('[data-menu-photo]')];
  const photoLabel = section.querySelector('[data-menu-photo-label]');
  if (!tabs.length || !panels.length) return null;

  const captionByGroup = new Map(menuData.groups.map((g) => [g.id, g.imageCaption]));
  const desktopMq = window.matchMedia('(min-width: 768px)');
  let activeId = tabs[0].dataset.menuTab;

  section.classList.add('js-menu-tabs');

  function syncLayout(focusTab = false) {
    const isDesktop = desktopMq.matches;

    tabs.forEach((tab) => {
      const selected = tab.dataset.menuTab === activeId;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.setAttribute('tabindex', selected ? '0' : '-1');
      if (selected && focusTab) tab.focus();
    });

    panels.forEach((panel) => {
      const match = panel.dataset.menuPanel === activeId;
      panel.hidden = isDesktop ? !match : false;
    });

    photos.forEach((photo) => {
      photo.classList.toggle('is-active', photo.dataset.menuPhoto === activeId);
    });

    if (photoLabel && captionByGroup.has(activeId)) {
      photoLabel.textContent = captionByGroup.get(activeId);
    }

    // Recalculate ScrollTrigger offsets because tab panel heights vary slightly
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  function selectTab(id, { focus = false } = {}) {
    if (!id) return;
    activeId = id;
    syncLayout(focus);
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      selectTab(tab.dataset.menuTab);
    });

    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        nextIdx = (idx + 1) % tabs.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        nextIdx = (idx - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = tabs.length - 1;
      }
      if (nextIdx !== null) {
        e.preventDefault();
        selectTab(tabs[nextIdx].dataset.menuTab, { focus: true });
      }
    });
  });

  desktopMq.addEventListener('change', () => syncLayout(false));
  syncLayout(false);

  return { selectTab };
}
