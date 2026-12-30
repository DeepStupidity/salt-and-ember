/**
 * Section 0: Fixed Nav state (transparent -> solid after 80px) & accessible mobile drawer
 * Focus-trapped drawer, closes on Esc, restores focus to trigger (§9).
 */
export function initNav({ scrollToTarget, onMenuToggle } = {}) {
  const header = document.querySelector('[data-site-header]');
  const openBtn = document.querySelector('[data-nav-open]');
  const closeBtn = document.querySelector('[data-nav-close]');
  const drawer = document.querySelector('[data-mobile-drawer]');
  const drawerLinks = drawer ? [...drawer.querySelectorAll('[data-drawer-link]')] : [];

  // Solid background after 80px scroll
  function updateHeader() {
    if (!header) return;
    header.classList.toggle('is-solid', window.scrollY > 80);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Mobile drawer open / close + focus trap
  let isOpen = false;
  let lastFocused = null;

  function getFocusable(container) {
    return [...container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];
  }

  function openDrawer() {
    if (!drawer || isOpen) return;
    isOpen = true;
    lastFocused = document.activeElement;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    openBtn?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (typeof onMenuToggle === 'function') onMenuToggle(true);
    closeBtn?.focus();
  }

  function closeDrawer({ restoreFocus = true } = {}) {
    if (!drawer || !isOpen) return;
    isOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    openBtn?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (typeof onMenuToggle === 'function') onMenuToggle(false);
    if (restoreFocus && lastFocused instanceof HTMLElement) {
      lastFocused.focus();
    } else if (restoreFocus) {
      openBtn?.focus();
    }
  }

  openBtn?.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', () => closeDrawer());

  // Close on Escape and trap Tab inside drawer
  document.addEventListener('keydown', (e) => {
    if (!isOpen || !drawer) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer({ restoreFocus: true });
      return;
    }
    if (e.key === 'Tab') {
      const focusable = getFocusable(drawer);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Drawer links close menu and smooth scroll
  drawerLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        closeDrawer({ restoreFocus: false });
        if (typeof scrollToTarget === 'function') {
          scrollToTarget(href);
        } else {
          document.querySelector(href)?.scrollIntoView();
        }
      }
    });
  });

  // Close drawer if resized back to desktop
  window.addEventListener('resize', () => {
    if (isOpen && window.innerWidth >= 768) {
      closeDrawer({ restoreFocus: false });
    }
  });

  return { updateHeader, closeDrawer };
}
