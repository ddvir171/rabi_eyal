(() => {
  const html = document.documentElement;

  const storageKey = 'roya_a11y';
  const defaultState = {
    contrast: false,
    underline: false,
    textSize: 0,
    stopMotion: false,
  };

  const loadState = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return { ...defaultState, ...parsed };
    } catch {
      return { ...defaultState };
    }
  };

  const saveState = (state) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore
    }
  };

  const applyState = (state) => {
    html.classList.toggle('a11y-contrast', !!state.contrast);
    html.classList.toggle('a11y-underline', !!state.underline);
    html.classList.toggle('a11y-stopmotion', !!state.stopMotion);
    html.classList.toggle('a11y-text-1', state.textSize === 1);
    html.classList.toggle('a11y-text-2', state.textSize === 2);
  };

  const state = loadState();
  applyState(state);

  const trapFocus = (container, e) => {
    if (e.key !== 'Tab') return;
    const focusables = Array.from(
      container.querySelectorAll(
        'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => {
      if (!(el instanceof HTMLElement)) return false;
      const style = window.getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const navToggle = document.querySelector('.navToggle');
  const mobileNav = document.querySelector('.mobileNav');

  if (navToggle && mobileNav) {
    const mobileNavId = mobileNav.id || 'mobileNav';
    mobileNav.id = mobileNavId;
    navToggle.setAttribute('aria-controls', mobileNavId);

    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!isOpen));
      mobileNav.hidden = isOpen;
    });

    mobileNav.addEventListener('click', (e) => {
      const a = e.target instanceof Element ? e.target.closest('a') : null;
      if (a) {
        navToggle.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      }
    });
  }

  const initGallerySelect = (root) => {
    const main = root.querySelector('[data-gallery-main]');
    const thumbs = root.querySelector('[data-gallery-thumbs]');
    if (!main || !thumbs) return;

    const getThumbButtons = () => Array.from(thumbs.querySelectorAll('button.thumb[data-src]'));
    const getSources = () => getThumbButtons().map((b) => b.getAttribute('data-src') || '').filter(Boolean);

    const ensureMainButton = () => {
      const mainWrap = root.querySelector('.gallerySelect__main');
      if (!mainWrap) return null;
      const existingBtn = mainWrap.querySelector('button.gallerySelect__mainBtn');
      if (existingBtn) return existingBtn;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallerySelect__mainBtn';
      btn.setAttribute('aria-label', 'פתח תמונה במסך מלא');
      btn.setAttribute('data-gallery-open', '');

      main.parentNode?.insertBefore(btn, main);
      btn.appendChild(main);
      return btn;
    };

    const mainBtn = ensureMainButton();

    const createLightbox = () => {
      const lb = document.createElement('div');
      lb.className = 'lightbox';
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'גלריה במסך מלא');

      lb.innerHTML = `
        <div class="lightbox__dialog" data-lightbox-dialog>
          <div class="lightbox__top">
            <div class="lightbox__title" data-lightbox-title>גלריה</div>
            <div class="lightbox__actions">
              <button class="lightbox__btn" type="button" data-lightbox-close aria-label="סגור">✕</button>
            </div>
          </div>
          <div class="lightbox__body">
            <img class="lightbox__img" alt="" data-lightbox-img />
            <button class="lightbox__nav lightbox__nav--prev" type="button" data-lightbox-prev aria-label="תמונה קודמת">›</button>
            <button class="lightbox__nav lightbox__nav--next" type="button" data-lightbox-next aria-label="תמונה הבאה">‹</button>
          </div>
        </div>
      `;
      document.body.appendChild(lb);
      return lb;
    };

    const lightbox = createLightbox();
    const dialog = lightbox.querySelector('[data-lightbox-dialog]');
    const img = lightbox.querySelector('[data-lightbox-img]');
    const btnClose = lightbox.querySelector('[data-lightbox-close]');
    const btnPrev = lightbox.querySelector('[data-lightbox-prev]');
    const btnNext = lightbox.querySelector('[data-lightbox-next]');
    const title = lightbox.querySelector('[data-lightbox-title]');

    let lastFocus = null;
    let index = 0;

    const setIndexFromSrc = (src) => {
      const sources = getSources();
      const i = sources.indexOf(src);
      index = i >= 0 ? i : 0;
    };

    const render = () => {
      if (!(img instanceof HTMLImageElement)) return;
      const sources = getSources();
      const src = sources[index] || sources[0] || main.getAttribute('src') || '';
      img.src = src;
      img.alt = main.getAttribute('alt') || 'תמונה בגלריה';
      if (title) title.textContent = `גלריה (${index + 1}/${Math.max(1, sources.length)})`;
    };

    const open = () => {
      lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setIndexFromSrc(main.getAttribute('src') || '');
      render();
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      const focusTarget = btnClose instanceof HTMLElement ? btnClose : dialog instanceof HTMLElement ? dialog : null;
      if (focusTarget) focusTarget.focus();
    };

    const close = () => {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    const prev = () => {
      const sources = getSources();
      if (!sources.length) return;
      index = (index - 1 + sources.length) % sources.length;
      render();
    };

    const next = () => {
      const sources = getSources();
      if (!sources.length) return;
      index = (index + 1) % sources.length;
      render();
    };

    if (mainBtn) {
      mainBtn.addEventListener('click', () => {
        if (root.hasAttribute('data-collapsed')) return;
        open();
      });
    }

    lightbox.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const inside = e.target.closest('[data-lightbox-dialog]');
      if (!inside) close();
    });
    if (btnClose) btnClose.addEventListener('click', () => close());
    if (btnPrev) btnPrev.addEventListener('click', () => prev());
    if (btnNext) btnNext.addEventListener('click', () => next());

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        next();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        prev();
        return;
      }
      if (dialog instanceof HTMLElement) trapFocus(dialog, e);
    });

    thumbs.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-src]') : null;
      if (!btn) return;
      const src = btn.getAttribute('data-src') || '';
      if (!src) return;

      main.setAttribute('src', src);
      root.removeAttribute('data-collapsed');

      const current = thumbs.querySelector('.thumb.is-active');
      if (current) current.classList.remove('is-active');
      btn.classList.add('is-active');
    });

    thumbs.addEventListener('keydown', (e) => {
      if (!(e.target instanceof Element)) return;
      const currentBtn = e.target.closest('button.thumb');
      if (!currentBtn) return;

      const buttons = getThumbButtons();
      const currentIndex = buttons.indexOf(currentBtn);
      if (currentIndex < 0) return;

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const dir = e.key === 'ArrowLeft' ? 1 : -1;
        const nextIndex = (currentIndex + dir + buttons.length) % buttons.length;
        buttons[nextIndex]?.focus();
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        currentBtn.click();
      }
    });
  };

  document.querySelectorAll('[data-gallery-select]').forEach((root) => initGallerySelect(root));

  const a11yBtn = document.querySelector('[data-a11y-btn]');
  const a11yPanel = document.querySelector('[data-a11y-panel]');
  const a11yClose = document.querySelector('[data-a11y-close]');
  const a11yReset = document.querySelector('[data-a11y-reset]');

  const setPressed = (el, value) => {
    if (!el) return;
    el.setAttribute('aria-pressed', value ? 'true' : 'false');
  };

  const syncA11yControls = () => {
    setPressed(document.querySelector('[data-a11y-contrast]'), state.contrast);
    setPressed(document.querySelector('[data-a11y-underline]'), state.underline);
    setPressed(document.querySelector('[data-a11y-stopmotion]'), state.stopMotion);

    const text0 = document.querySelector('[data-a11y-text="0"]');
    const text1 = document.querySelector('[data-a11y-text="1"]');
    const text2 = document.querySelector('[data-a11y-text="2"]');
    setPressed(text0, state.textSize === 0);
    setPressed(text1, state.textSize === 1);
    setPressed(text2, state.textSize === 2);
  };

  const setPanelOpen = (open) => {
    if (!a11yBtn || !a11yPanel) return;
    a11yBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    a11yPanel.hidden = !open;
    if (open) {
      syncA11yControls();
      const first = a11yPanel.querySelector('button');
      if (first) first.focus();
    } else {
      a11yBtn.focus();
    }
  };

  if (a11yBtn && a11yPanel) {
    const panelId = a11yPanel.id || 'a11yPanel';
    a11yPanel.id = panelId;
    a11yBtn.setAttribute('aria-controls', panelId);

    setPanelOpen(false);

    a11yBtn.addEventListener('click', () => {
      const isOpen = a11yBtn.getAttribute('aria-expanded') === 'true';
      setPanelOpen(!isOpen);
    });

    if (a11yClose) {
      a11yClose.addEventListener('click', () => setPanelOpen(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const isOpen = a11yBtn.getAttribute('aria-expanded') === 'true';
      if (!isOpen) return;
      e.preventDefault();
      setPanelOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      const isOpen = a11yBtn.getAttribute('aria-expanded') === 'true';
      if (!isOpen) return;
      if (!(a11yPanel instanceof HTMLElement)) return;
      trapFocus(a11yPanel, e);
    });

    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const isOpen = a11yBtn.getAttribute('aria-expanded') === 'true';
      if (!isOpen) return;
      const inside = !!t.closest('[data-a11y-panel]') || !!t.closest('[data-a11y-btn]');
      if (!inside) setPanelOpen(false);
    });

    const wireToggle = (selector, onToggle) => {
      const el = document.querySelector(selector);
      if (!el) return;
      el.addEventListener('click', () => {
        onToggle();
        applyState(state);
        saveState(state);
        syncA11yControls();
      });
    };

    wireToggle('[data-a11y-contrast]', () => {
      state.contrast = !state.contrast;
    });
    wireToggle('[data-a11y-underline]', () => {
      state.underline = !state.underline;
    });
    wireToggle('[data-a11y-stopmotion]', () => {
      state.stopMotion = !state.stopMotion;
    });

    ['0', '1', '2'].forEach((v) => {
      wireToggle(`[data-a11y-text="${v}"]`, () => {
        state.textSize = Number(v);
      });
    });

    if (a11yReset) {
      a11yReset.addEventListener('click', () => {
        state.contrast = false;
        state.underline = false;
        state.textSize = 0;
        state.stopMotion = false;
        applyState(state);
        saveState(state);
        syncA11yControls();
      });
    }

    syncA11yControls();
  }

  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      const message = String(fd.get('message') || '').trim();

      const text = `שם: ${name}\nטלפון: ${phone}\n\n${message}`;
      const url = `https://wa.me/972509188904?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank', 'noreferrer');
    });
  }
})();
