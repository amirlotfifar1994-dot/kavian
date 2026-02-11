/* ==========================================================================
   KAVICO Mobile Navigation Fix — v6 (single source of truth)
   
   REPLACES: nav-mobile-fix v2, v3, v4, v5 — remove all of them.
   NEUTRALIZES: the "Mobile menu" block inside app_min.js (see bottom).
   
   What this does:
   - Single open/close state machine.
   - Breakpoint: 900 px (aligned with CSS media queries).
   - Moves <nav> + backdrop to <body> on open to escape stacking contexts.
   - Delegated dropdown toggling (survives i18n / DOM mutations).
   - Single ✕ close button (guarded, never duplicated).
   - Outside-click, backdrop-click, ESC close.
   - Focus trap + restore for accessibility.
   - Clean desktop restore on resize.
   ========================================================================== */
(function () {
  'use strict';

  // ── Guard: only one instance ever ──────────────────────────────────────
  if (window.__KAVICO_NAV_V6__) return;
  window.__KAVICO_NAV_V6__ = true;

  // ── Helpers ────────────────────────────────────────────────────────────
  var q  = function (sel, root) { return (root || document).querySelector(sel); };
  var qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function isMobile () {
    try { return window.matchMedia('(max-width: 900px)').matches; }
    catch (e) { return (window.innerWidth || 0) <= 900; }
  }

  // ── Single shared state ────────────────────────────────────────────────
  var state = {
    open             : false,
    lastFocusedEl    : null,
    origMenuParent   : null,
    origMenuNext     : null,
    origBackdropParent : null,
    origBackdropNext   : null,
    outsideInstalled : false,
    ddDelegated      : false,
    closeButtonAdded : false
  };

  // ── DOM finders ────────────────────────────────────────────────────────
  function getMenu     () { return q('#navMenu') || q('.nav-menu') || q('.nav-panel'); }
  function getBackdrop () { return q('.nav-backdrop') || q('#navBackdrop'); }
  function getOpenBtn  () { return q('#menuBtn') || q('[data-nav-open]') || q('.menu-toggle'); }

  function ensureBackdrop (bd) {
    if (bd) return bd;
    var el = document.createElement('div');
    el.className = 'nav-backdrop';
    el.style.display = 'none';
    document.body.appendChild(el);
    return el;
  }

  // ── Scroll lock ────────────────────────────────────────────────────────
  function lockScroll (lock) {
    try {
      document.documentElement.classList.toggle('nav-open', !!lock);
      document.body.style.overflow  = lock ? 'hidden' : '';
      document.body.style.touchAction = lock ? 'none'   : '';
      try { document.documentElement.style.overscrollBehavior = lock ? 'contain' : ''; } catch (e) {}
    } catch (e) {}
  }

  // ── Move / restore nav in DOM ──────────────────────────────────────────
  function moveToBody (el, type) {
    if (!el || el.parentElement === document.body) return;
    if (type === 'menu') {
      state.origMenuParent = el.parentElement;
      state.origMenuNext   = el.nextSibling;
    } else {
      state.origBackdropParent = el.parentElement;
      state.origBackdropNext   = el.nextSibling;
    }
    document.body.appendChild(el);
  }

  function restoreFromBody (el, type) {
    try {
      if (!el || el.parentElement !== document.body) return;
      var parent = (type === 'menu') ? state.origMenuParent   : state.origBackdropParent;
      var next   = (type === 'menu') ? state.origMenuNext     : state.origBackdropNext;
      if (parent) {
        if (next && next.parentNode === parent) parent.insertBefore(el, next);
        else parent.appendChild(el);
      }
    } catch (e) {}
  }

  // ── Inline style forcing (beats any CSS) ──────────────────────────────
  var MENU_PROPS = ['flex-direction','visibility','opacity','pointer-events',
                    'transform','z-index','position','inset','height','max-height',
                    'overflow','-webkit-overflow-scrolling'];

  function forceMenuStyle (menu, open) {
    if (!menu) return;
    if (open) {
      menu.style.display            = 'flex';
      menu.style.flexDirection      = 'column';
      menu.style.visibility         = 'visible';
      menu.style.opacity            = '1';
      menu.style.pointerEvents      = 'auto';
      menu.style.transform          = 'none';
      menu.style.zIndex             = '2147483646';
      menu.style.position           = 'fixed';
      menu.style.inset              = '0';
      menu.style.height             = '100dvh';
      menu.style.maxHeight          = '100dvh';
      menu.style.overflow           = 'auto';
      menu.style.webkitOverflowScrolling = 'touch';
    } else {
      menu.style.display = 'none';
      MENU_PROPS.forEach(function (p) { menu.style.removeProperty(p); });
    }
  }

  function forceBackdropStyle (bd, open) {
    if (!bd) return;
    if (open) {
      bd.style.display         = 'block';
      bd.style.position        = 'fixed';
      bd.style.inset           = '0';
      bd.style.zIndex          = '2147483645';
      bd.style.background      = 'rgba(0,0,0,.45)';
      bd.style.backdropFilter  = 'blur(2px)';
      bd.style.webkitBackdropFilter = 'blur(2px)';
    } else {
      bd.style.display = 'none';
      ['position','inset','z-index','background','backdrop-filter','-webkit-backdrop-filter']
        .forEach(function (p) { bd.style.removeProperty(p); });
    }
  }

  // ── Close button (one instance, guarded) ───────────────────────────────
  function ensureCloseButton (menu, bd) {
    if (!menu || state.closeButtonAdded) return;
    if (q('.nav-close', menu)) { state.closeButtonAdded = true; return; }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-close';
    var isEn = ((document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0);
    btn.setAttribute('aria-label', isEn ? 'Close menu' : 'بسته منو');
    btn.innerHTML = '✕';
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      closeMenu(menu, bd);
    }, { passive: false });

    // insert at very top of menu
    menu.insertBefore(btn, menu.firstChild);
    state.closeButtonAdded = true;
  }

  // ── Delegated dropdown toggle (survives DOM mutations) ─────────────────
  function ensureDropdownDelegation (menu) {
    if (!menu || state.ddDelegated) return;
    state.ddDelegated = true;

    menu.classList.add('nav-overlay'); // CSS hook: static sub-menus inside overlay

    function closeOthers (keep) {
      qa('details.nav-dd[open]', menu).forEach(function (d) {
        if (d !== keep) d.removeAttribute('open');
      });
    }

    function handleToggle (e) {
      if (!isMobile()) return;
      var summary = e.target && e.target.closest ? e.target.closest('summary') : null;
      if (!summary) return;
      var details = summary.closest && summary.closest('details.nav-dd');
      if (!details || !menu.contains(details)) return;

      e.preventDefault();
      e.stopPropagation();
      try{ e.stopImmediatePropagation && e.stopImmediatePropagation(); }catch(_e){}

      if (details.hasAttribute('open')) {
        details.removeAttribute('open');
      } else {
        details.setAttribute('open', '');
        closeOthers(details);
      }
    }

    var _lastPU = 0;
    if (window.PointerEvent) {
      menu.addEventListener('pointerup', function (e) { _lastPU = Date.now(); handleToggle(e); }, { passive: false, capture: true });
      // On touch browsers, click fires after pointerup; ignore that duplicate.
      menu.addEventListener('click', function (e) {
        if ((Date.now() - _lastPU) < 450) return;
        handleToggle(e);
      }, { passive: false, capture: true });
    } else {
      menu.addEventListener('click', handleToggle, { passive: false, capture: true });
    }

    // Prevent taps inside menu from bubbling to outside-close
    menu.addEventListener('pointerdown', function (e) {
      if (!isMobile() || !state.open) return;
      e.stopPropagation();
      try{ e.stopImmediatePropagation && e.stopImmediatePropagation(); }catch(_e){}
    }, { capture: true });
  }

  // ── Focus trap ─────────────────────────────────────────────────────────
  var _trapHandler = null;

  function installFocusTrap (menu) {
    removeFocusTrap();
    var focusables = function () {
      return qa('a, button, summary, [tabindex]:not([tabindex="-1"])', menu)
        .filter(function (el) {
          return el && !el.hasAttribute('disabled') &&
                 el.getAttribute('aria-hidden') !== 'true' &&
                 el.tabIndex !== -1 &&
                 el.offsetParent !== null;
        });
    };
    _trapHandler = function (ev) {
      if (!state.open || ev.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      var active = document.activeElement;
      if (ev.shiftKey) {
        if (active === first || !menu.contains(active)) { ev.preventDefault(); last.focus(); }
      } else {
        if (active === last) { ev.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', _trapHandler, true);
  }

  function removeFocusTrap () {
    if (_trapHandler) {
      document.removeEventListener('keydown', _trapHandler, true);
      _trapHandler = null;
    }
  }

  // ── OPEN ───────────────────────────────────────────────────────────────
  function openMenu (menu, bd) {
    if (state.open || !isMobile()) return;
    state.open = true;

    // Remember where focus was
    try { state.lastFocusedEl = document.activeElement; } catch (e) { state.lastFocusedEl = null; }

    // Move to body (escapes any stacking context / clip: hidden)
    moveToBody(bd,   'backdrop');
    moveToBody(menu, 'menu');

    // Style
    forceBackdropStyle(bd, true);
    forceMenuStyle(menu, true);
    lockScroll(true);

    // UI enhancements (all guarded internally)
    ensureDropdownDelegation(menu);
    ensureCloseButton(menu, bd);

    // Accessibility
    try { menu.setAttribute('aria-hidden', 'false'); } catch (e) {}
    installFocusTrap(menu);
    try {
      var first = q('a, button, summary, [tabindex]:not([tabindex="-1"])', menu);
      if (first && first.focus) setTimeout(function () { try { first.focus(); } catch (e) {} }, 0);
    } catch (e) {}

    // Sync class-based state (some CSS / legacy code reads these)
    try {
      document.body.classList.add('nav-open');
      var btn = getOpenBtn();
      if (btn) { btn.classList.add('active'); btn.setAttribute('aria-expanded', 'true'); }
    } catch (e) {}
  }

  // ── CLOSE ──────────────────────────────────────────────────────────────
  function closeMenu (menu, bd) {
    if (!state.open) return;
    state.open = false;

    // Close all open dropdowns so next open is clean
    try { qa('details.nav-dd[open]', menu).forEach(function (d) { d.removeAttribute('open'); }); } catch (e) {}

    // Style
    forceMenuStyle(menu, false);
    forceBackdropStyle(bd, false);
    lockScroll(false);

    // Restore nav to original position
    restoreFromBody(menu, 'menu');
    restoreFromBody(bd,   'backdrop');

    // Accessibility
    try { menu.setAttribute('aria-hidden', 'true'); } catch (e) {}
    removeFocusTrap();
    try {
      if (state.lastFocusedEl && state.lastFocusedEl.focus) state.lastFocusedEl.focus();
      else { var btn = getOpenBtn(); if (btn) btn.focus(); }
    } catch (e) {}
    state.lastFocusedEl = null;

    // Sync class-based state
    try {
      document.body.classList.remove('nav-open');
      var btn2 = getOpenBtn();
      if (btn2) { btn2.classList.remove('active'); btn2.setAttribute('aria-expanded', 'false'); }
    } catch (e) {}
  }

  // ── Desktop restore ────────────────────────────────────────────────────
  function ensureDesktop (menu, bd) {
    try {
      state.open = false;
      restoreFromBody(menu, 'menu');
      restoreFromBody(bd,   'backdrop');

      if (menu) {
        menu.style.removeProperty('display');
        MENU_PROPS.forEach(function (p) { menu.style.removeProperty(p); });
        menu.classList.remove('nav-overlay');
        menu.setAttribute('aria-hidden', 'false');
      }
      if (bd) forceBackdropStyle(bd, false);
      lockScroll(false);
      removeFocusTrap();

      // Sync classes
      document.body.classList.remove('nav-open');
      var btn = getOpenBtn();
      if (btn) { btn.classList.remove('active'); btn.setAttribute('aria-expanded', 'false'); }
    } catch (e) {}
  }

  // ── Outside-close + ESC (installed once) ───────────────────────────────
  function installGlobalListeners (menu, bd, toggleBtn) {
    if (state.outsideInstalled) return;
    state.outsideInstalled = true;

    // Backdrop click
    if (bd) {
      bd.addEventListener('click', function () { if (state.open) closeMenu(menu, bd); });
    }

    // Click / pointer outside menu
    document.addEventListener('pointerdown', function (e) {
      if (!state.open || !isMobile()) return;
      var t = e.target;
      if (toggleBtn && (t === toggleBtn || (toggleBtn.contains && toggleBtn.contains(t)))) return;
      if (menu && (t === menu || (menu.contains && menu.contains(t)))) return;
      closeMenu(menu, bd);
    }, true);

    // ESC
    document.addEventListener('keydown', function (e) {
      if (!state.open) return;
      if (e.key === 'Escape') closeMenu(menu, bd);
    });

    // Close on nav link click (navigation away)
    menu.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      var href = a.getAttribute('href');
      if (href && href !== '#') closeMenu(menu, bd);
    });
  }

  // ── NEUTRALIZE app_min.js mobile block ─────────────────────────────────
  // app_min.js binds its own click handler on #menuBtn and also installs a
  // scroll-close listener. We neutralize both by cloning the button AFTER
  // app_min has run, stripping its listeners, and binding only ours.
  // The clone is guarded so it happens exactly once.
  function neutralizeAppMin (btn) {
    if (!btn) return btn;
    if (btn.dataset.kavicoNavV6) return btn; // already neutralized

    var clone = btn.cloneNode(true);
    clone.dataset.kavicoNavV6 = '1';
    // Also mark so v2's clone guard doesn't fire again
    clone.dataset.kavicoMenuPatched = '1';
    try { btn.parentNode.replaceChild(clone, btn); } catch (e) { return btn; }
    return clone;
  }


  // ── NEUTRALIZE legacy listeners inside menu subtree ─────────────────────
  // app_min.js (and older nav-mobile-fix versions) bind listeners directly on
  // <a>, <summary>, <details> inside the menu. Cloning the menu element
  // removes those listeners without touching app_min.js.
  function neutralizeLegacyMenuSubtree (menu) {
    if (!menu) return menu;
    if (menu.dataset && menu.dataset.kavicoNavV6MenuCloned) return menu;

    try {
      var clone = menu.cloneNode(true);
      if (clone.dataset) clone.dataset.kavicoNavV6MenuCloned = '1';
      if (menu.parentNode) menu.parentNode.replaceChild(clone, menu);
      return clone;
    } catch (e) {
      return menu;
    }
  }

  // ── INIT ───────────────────────────────────────────────────────────────
  function init () {
    var menu = getMenu();
    if (!menu) return;

    // Remove legacy listeners bound inside the menu subtree (app_min/v2-v5)
    menu = neutralizeLegacyMenuSubtree(menu);

    var btn = getOpenBtn();
    btn = neutralizeAppMin(btn);           // strip app_min listeners

    var bd = ensureBackdrop(getBackdrop());

    // Initial mobile state
    if (isMobile()) {
      menu.style.display = 'none';
      menu.setAttribute('aria-hidden', 'true');
    } else {
      ensureDesktop(menu, bd);
    }

    // Bind open button (once)
    if (btn && !btn.__kavicoV6Bound) {
      btn.__kavicoV6Bound = true;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (!isMobile()) return;
        if (state.open) closeMenu(menu, bd);
        else            openMenu(menu, bd);
      }, { passive: false });
    }

    installGlobalListeners(menu, bd, btn);

    // Resize / orientation: switch between mobile overlay and desktop nav
    var lastMobile = isMobile();
    window.addEventListener('resize', function () {
      var nowMobile = isMobile();
      if (nowMobile !== lastMobile) {
        lastMobile = nowMobile;
        if (!nowMobile) {
          ensureDesktop(menu, bd);
        } else {
          // Entering mobile: close overlay cleanly, hide menu until toggled
          if (state.open) closeMenu(menu, bd);
          menu.style.display = 'none';
          menu.setAttribute('aria-hidden', 'true');
        }
      }
    }, { passive: true });
  }

  // ── Boot ───────────────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

})();