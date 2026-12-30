import { ScrollTrigger } from 'gsap/ScrollTrigger';
import menuData from '../data/menu.json';

/**
 * Section 4: Accessible ARIA tabs (desktop) + stacked groups (mobile)
 * + dish-to-aside hover/focus photo & label sync (§3, §9).
 * Roving tabindex with ArrowLeft / ArrowRight / Home / End keyboard navigation.
 */
export function initMenu() {
  const section = document.querySelector('[data-menu-section]');
  if (!section) return null;

  const tabs = [...section.querySelectorAll('[data-menu-tab]')];
  const panels = [...section.querySelectorAll('[data-menu-panel]')];
  const photos = [...section.querySelectorAll('[data-menu-photo]')];
  const photoLabel = section.querySelector('[data-menu-photo-label]');
  const groupsWrap = section.querySelector('[data-menu-groups]');
  const dishItems = [...section.querySelectorAll('[data-menu-dish]')];
  const cellarDetails = section.querySelector('[data-menu-cellar]');
  if (!tabs.length || !panels.length) return null;

  const captionByGroup = new Map(menuData.groups.map((g) => [g.id, g.imageCaption]));
  const photoKeys = new Set(photos.map((p) => p.dataset.menuPhoto));
  const desktopMq = window.matchMedia('(min-width: 768px)');
  let activeId = tabs[0].dataset.menuTab;

  section.classList.add('js-menu-tabs');

  function setAsidePreview(photoKey, labelText) {
    const resolvedKey = photoKeys.has(photoKey) ? photoKey : activeId;
    photos.forEach((photo) => {
      photo.classList.toggle('is-active', photo.dataset.menuPhoto === resolvedKey);
    });
    if (photoLabel && labelText) {
      photoLabel.textContent = labelText;
    }
  }

  function restoreDefaultAside() {
    setAsidePreview(activeId, captionByGroup.get(activeId) || '');
  }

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

    restoreDefaultAside();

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

  // Dish-to-aside hover & focus sync
  dishItems.forEach((item) => {
    const activateDish = () => {
      const dishName = item.dataset.menuDish;
      const photoKey = item.dataset.menuPhotoKey || activeId;
      setAsidePreview(photoKey, dishName);
    };
    item.addEventListener('mouseenter', activateDish);
    item.addEventListener('focus', activateDish);
  });

  groupsWrap?.addEventListener('mouseleave', restoreDefaultAside);
  groupsWrap?.addEventListener('focusout', (e) => {
    if (!groupsWrap.contains(e.relatedTarget)) {
      restoreDefaultAside();
    }
  });

  // Refresh ScrollTrigger when native <details> Cellar & Bar toggles height
  cellarDetails?.addEventListener('toggle', () => {
    requestAnimationFrame(() => ScrollTrigger.refresh());
  });

  desktopMq.addEventListener('change', () => syncLayout(false));
  syncLayout(false);

  return { selectTab };
}
