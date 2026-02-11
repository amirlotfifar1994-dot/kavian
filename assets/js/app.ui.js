function bindSliderNav(){
  try{
    document.querySelectorAll('.slider-container').forEach(container => {
      const track = container.querySelector('.slider-track');
      if (!track) return;

      const prev = container.querySelector('.slider-nav.prev');
      const next = container.querySelector('.slider-nav.next');

      // ------------------------------------------------------------
      // UX: Enable/disable prev/next at ends (works for RTL/LTR)
      // We use the same geometry-based "current slide" heuristic so
      // buttons never feel dead and never rely on scrollLeft quirks.
      // ------------------------------------------------------------
      const slides = () => Array.from(track.querySelectorAll('.slide'));

      const getCurrentIndex = () => {
        const s = slides();
        if (!s.length) return 0;
        const trackRect = track.getBoundingClientRect();
        const trackCenter = trackRect.left + (trackRect.width / 2);
        let currentIndex = 0;
        let bestDist = Infinity;
        s.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const c = r.left + (r.width / 2);
          const d = Math.abs(c - trackCenter);
          if (d < bestDist) {
            bestDist = d;
            currentIndex = i;
          }
        });
        return currentIndex;
      };
      const isRTL = () => {
        try {
          const dir = getComputedStyle(track).direction || document.documentElement.getAttribute('dir') || '';
          return String(dir).toLowerCase() === 'rtl';
        } catch (_e) { return false; }
      };

      // First slide aligned with the visual "start" edge (works better when 3 cards are visible)
      const getFirstIndex = () => {
        const s = slides();
        if (!s.length) return 0;
        const trackRect = track.getBoundingClientRect();
        const rtl = isRTL();
        const startEdge = rtl ? trackRect.right : trackRect.left;

        let firstIndex = 0;
        let bestDist = Infinity;

        s.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const edge = rtl ? r.right : r.left;
          const d = Math.abs(edge - startEdge);
          if (d < bestDist) {
            bestDist = d;
            firstIndex = i;
          }
        });
        return firstIndex;
      };


      const setDisabled = (btn, disabled) => {
        if (!btn) return;
        try {
          btn.disabled = !!disabled;
        } catch (_e) {
          // ignore
        }
        btn.classList.toggle('is-disabled', !!disabled);
        btn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
        if (disabled) btn.setAttribute('tabindex', '-1');
        else btn.removeAttribute('tabindex');
      };

      const updateNavState = () => {
        const s = slides();
        if (!s.length) {
          setDisabled(prev, true);
          setDisabled(next, true);
          return;
        }
        const firstIdx = getFirstIndex();
        setDisabled(prev, firstIdx <= 0);
        setDisabled(next, firstIdx >= (s.length - 1));

        const idx = getCurrentIndex();

        // Mark the visually-centered slide for CSS animation / emphasis
        try {
          s.forEach((el, i) => {
            if (i === idx) el.classList.add('is-center');
            else el.classList.remove('is-center');
          });
        } catch (_e) {}
      };

      // Throttle scroll updates
      let raf = 0;
      const scheduleUpdate = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          updateNavState();
        });
      };

      track.addEventListener('scroll', scheduleUpdate, { passive: true });
      window.addEventListener('resize', scheduleUpdate, { passive: true });
      // Initial state (after layout)
      setTimeout(updateNavState, 0);
      setTimeout(updateNavState, 350);

      const bind = (btn, dir) => {
        if (!btn) return;
        btn.addEventListener('click', (e) => {
          // If disabled, do nothing.
          if (btn.disabled || btn.classList.contains('is-disabled')) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          // Prevent any default page jump and avoid interfering with drag handlers
          e.preventDefault();
          e.stopPropagation();

          // Prefer geometry-based navigation to avoid RTL scrollLeft inconsistencies
          if (typeof window.__slideScrollLegacy === 'function') {
            window.__slideScrollLegacy(btn, dir);
            // Keep the enabled/disabled state in sync even when auto-scroll is paused.
            scheduleUpdate();
            setTimeout(scheduleUpdate, 180);
            return;
          }

          // Fallback: scrollIntoView using the closest slide to the visual center
          const slides = Array.from(track.querySelectorAll('.slide'));
          if (!slides.length) return;

          const currentIndex = getFirstIndex();

          const step = (dir === 'next') ? 1 : -1;
          const targetIndex = Math.min(slides.length - 1, Math.max(0, currentIndex + step));

          try {
            slides[targetIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
          } catch (_err) {
            // Older browsers
            track.scrollLeft = slides[targetIndex].offsetLeft;
          }

          // Schedule nav-state refresh after motion starts
          scheduleUpdate();
          setTimeout(scheduleUpdate, 180);
        }, { passive: false });
      };

      bind(prev, 'prev');
      bind(next, 'next');
    });
  }catch(_e){}
}
document.addEventListener('DOMContentLoaded', () => { if (document.querySelector('.slider-container')) bindSliderNav(); });
document.addEventListener('DOMContentLoaded', () => {
  try {
    if (!document.querySelector('.slider-container')) return;
    if (typeof window.initAutoScrollSliders === 'function') window.initAutoScrollSliders();
  } catch (_e) {}
});

(function() {
        // ------------------------------------------------------------
        // Global slider navigation (desktop + mobile + RTL/LTR)
        // ------------------------------------------------------------
        // We intentionally avoid raw scrollLeft math here because RTL scrolling
        // differs across browsers and can make buttons appear "dead".
        // Instead, we scroll to the next/prev slide using geometry + scrollIntoView.
        // Legacy implementation kept for reference only. Do NOT bind to onclick.
        window.__slideScrollLegacy = function(btn, direction) {
            try {
                const container = btn && btn.closest('.slider-container');
                const track = container && container.querySelector('.slider-track');
                if (!track) return;

                const slides = Array.from(track.querySelectorAll('.slide'));
                if (!slides.length) return;

                // Find the slide aligned with the track's visual "start" edge (more predictable when multiple cards are visible).
                const trackRect = track.getBoundingClientRect();
                const rtl = (() => {
                    try {
                        const dir = getComputedStyle(track).direction || document.documentElement.getAttribute('dir') || '';
                        return String(dir).toLowerCase() === 'rtl';
                    } catch (_e) { return false; }
                })();
                const startEdge = rtl ? trackRect.right : trackRect.left;

                let currentIndex = 0;
                let bestDist = Infinity;

                slides.forEach((s, i) => {
                    const r = s.getBoundingClientRect();
                    const edge = rtl ? r.right : r.left;
                    const d = Math.abs(edge - startEdge);
                    if (d < bestDist) {
                        bestDist = d;
                        currentIndex = i;
                    }
                });
                const step = (direction === 'next') ? 1 : -1;
                const targetIndex = Math.min(slides.length - 1, Math.max(0, currentIndex + step));

                // Pause any auto-scroll on this track (especially ceramic slider).
                const now = Date.now();
                track.dataset.pauseUntil = String(now + 2500);

                slides[targetIndex].scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                    inline: 'start'
                });
            } catch (e) {
                // Silent fail: slider buttons should never break the page.
            }
        };

                /*
                 * Auto-scroll initializer for slider tracks marked with `.auto-scroll`.
                 * - Only enabled on Windows desktop (per user request)
                 * - Respects `prefers-reduced-motion` and coarse pointers (touch)
                 * - Pauses when user interacts (hover, focus, touch, scroll)
                 */
                function initAutoScrollSliders(){
                  try{
                    // Respect reduced motion
                    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                    // Only enable on Windows desktop
                    if (!/Windows|Win32|Win64|Windows NT/i.test(navigator.userAgent)) return;
                    // Avoid enabling on touch-first devices
                    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

                    // Prefer explicit markers (`.auto-scroll` or `[data-auto]`).
                    let targets = Array.from(document.querySelectorAll('.slider-track.auto-scroll, .slider-track[data-auto]'));
                    // If none explicitly marked, fall back to enabling for all tracks (unless opted-out via `data-no-auto`)
                    if (!targets.length) {
                        targets = Array.from(document.querySelectorAll('.slider-track')).filter(t => !t.hasAttribute('data-no-auto'));
                    }

                    targets.forEach(track => {
                      if (track.__autoScrollInit) return; // idempotent
                      track.__autoScrollInit = true;

                      const pauseMs = 5200; // pause after user interaction
                      const intervalMs = 5200; // advance interval

                      const slides = () => Array.from(track.querySelectorAll('.slide'));

                      const getCurrentIndex = () => {
                        const s = slides();
                        if (!s.length) return 0;
                        const trackRect = track.getBoundingClientRect();
                        const trackCenter = trackRect.left + (trackRect.width / 2);
                        let currentIndex = 0;
                        let bestDist = Infinity;
                        s.forEach((el, i) => {
                          const r = el.getBoundingClientRect();
                          const c = r.left + (r.width / 2);
                          const d = Math.abs(c - trackCenter);
                          if (d < bestDist) { bestDist = d; currentIndex = i; }
                        });
                        return currentIndex;
                      };

                      const shouldPause = () => {
                        const p = Number(track.dataset.pauseUntil || 0);
                        return Date.now() < p;
                      };

                      const armPause = (ms) => { track.dataset.pauseUntil = String(Date.now() + (ms || pauseMs)); };

                      // Pause on interactions
                      track.addEventListener('mouseenter',()=> armPause(6000));
                      track.addEventListener('focusin',()=> armPause(6000));
                      track.addEventListener('touchstart',()=> armPause(6000), {passive:true});
                      track.addEventListener('scroll',()=> armPause(2500), {passive:true});

                      document.addEventListener('DOMContentLoaded', () => { if (document.querySelector('.zoom-wrap')) initZoomableImages(); });

                      function initZoomableImages(){
                        try{
                          if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                          document.querySelectorAll('.zoom-wrap').forEach(container => {
                            const img = container.querySelector('img');
                            if (!img) return;

                            let scale = 1;
                            const zoomScale = parseFloat(container.getAttribute('data-zoom') || '1.18');
                            let tx = 0, ty = 0;
                            let pointerId = null;
                            let startX = 0, startY = 0;
                            let isPanning = false;

                            const apply = () => {
                              try{ img.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')'; } catch(_e){}
                            };

                            const clampTranslate = () => {
                              const cRect = container.getBoundingClientRect();
                              const iRect = img.getBoundingClientRect();
                              const scaledW = iRect.width * scale;
                              const scaledH = iRect.height * scale;
                              const maxX = Math.max(0, (scaledW - cRect.width) / 2);
                              const maxY = Math.max(0, (scaledH - cRect.height) / 2);
                              if (tx > maxX) tx = maxX;
                              if (tx < -maxX) tx = -maxX;
                              if (ty > maxY) ty = maxY;
                              if (ty < -maxY) ty = -maxY;
                            };

                            const toggleZoom = (clientX, clientY) => {
                              if (scale === 1) {
                                scale = zoomScale;
                                container.classList.add('is-zoomed');
                                tx = 0; ty = 0;
                              } else {
                                scale = 1;
                                tx = 0; ty = 0;
                                container.classList.remove('is-zoomed');
                                container.classList.remove('is-panning');
                              }
                              apply();
                            };

                            // Double-click / double-tap to toggle
                            let lastTap = 0;
                            container.addEventListener('dblclick', (e) => { e.preventDefault(); toggleZoom(e.clientX, e.clientY); });
                            container.addEventListener('touchend', (e) => {
                              const now = Date.now();
                              if (now - lastTap < 300){ e.preventDefault(); toggleZoom(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }
                              lastTap = now;
                            }, { passive: false });

                            // Pointer-based panning
                            container.addEventListener('pointerdown', (e) => {
                              if (scale === 1) return;
                              pointerId = e.pointerId;
                              try{ container.setPointerCapture(pointerId); }catch(_e){}
                              isPanning = true;
                              container.classList.add('is-panning');
                              startX = e.clientX - tx;
                              startY = e.clientY - ty;
                            });

                            container.addEventListener('pointermove', (e) => {
                              if (!isPanning || e.pointerId !== pointerId) return;
                              tx = e.clientX - startX;
                              ty = e.clientY - startY;
                              clampTranslate();
                              apply();
                              e.preventDefault();
                            }, { passive: false });

                            const endPan = (e) => {
                              if (!isPanning) return;
                              isPanning = false;
                              try{ container.releasePointerCapture(pointerId); }catch(_e){}
                              pointerId = null;
                              container.classList.remove('is-panning');
                            };
                            container.addEventListener('pointerup', endPan);
                            container.addEventListener('pointercancel', endPan);

                            // Reset on resize
                            window.addEventListener('resize', () => { if (scale !== 1){ clampTranslate(); apply(); } });
                          });
                        }catch(_e){}
                      }
                      });
                    }catch(_e){}
                  }

        // Persian numbers
        const toFa = n => {
            const d = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
            return String(n).split('').map(c => {
                const x = c.charCodeAt(0) - 48;
                return x >= 0 && x <= 9 ? d[x] : c;
            }).join('');
        };

        
        const formatNum = (n) => {
            const lang = (document.documentElement.getAttribute('lang') || 'fa');
            return (lang === 'fa') ? toFa(n) : String(n);
        };

// Mobile menu
const menuBtn = document.getElementById('menuBtn');
const nav = document.getElementById('nav');

if (menuBtn && nav) {
    let lastFocusedEl = null;
    let trapKeydown = null;
    // Backdrop (used on mobile to close menu by tapping outside)
    let backdrop = document.querySelector('.nav-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'nav-backdrop';
        document.body.appendChild(backdrop);
    }

    const closeMobileMenu = () => {
        menuBtn.classList.remove('active');
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
        // close any open dropdown groups (details)
        nav.querySelectorAll('details[open]').forEach(d => d.removeAttribute('open'));
        // focus restore + trap cleanup
        try{ if (trapKeydown) { document.removeEventListener('keydown', trapKeydown, true); trapKeydown = null; } }catch(e){}
        try{ if (lastFocusedEl && lastFocusedEl.focus) lastFocusedEl.focus(); else menuBtn.focus(); }catch(e){}
        lastFocusedEl = null;
    };

    const openMobileMenu = () => {
        menuBtn.classList.add('active');
        nav.classList.add('open');
        menuBtn.setAttribute('aria-expanded', 'true');
        document.body.classList.add('nav-open');
        // focus trap for accessibility (mobile)
        try{ lastFocusedEl = document.activeElement; }catch(e){ lastFocusedEl = null; }
        try{
            if (trapKeydown) { document.removeEventListener('keydown', trapKeydown, true); trapKeydown = null; }
            const focusables = () => Array.from(nav.querySelectorAll('a, button, summary, [tabindex]:not([tabindex="-1"])'))
              .filter(el => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && el.tabIndex !== -1 && el.offsetParent !== null);
            const setInitialFocus = () => {
              const f = focusables();
              if (f.length) f[0].focus();
            };
            setTimeout(setInitialFocus, 0);
            trapKeydown = function(ev){
              if (!isMenuOpen()) return;
              if (ev.key !== 'Tab') return;
              const f = focusables();
              if (!f.length) return;
              const first = f[0];
              const last = f[f.length - 1];
              const active = document.activeElement;
              if (ev.shiftKey){
                if (active === first || !nav.contains(active)){
                  ev.preventDefault(); last.focus();
                }
              } else {
                if (active === last){
                  ev.preventDefault(); first.focus();
                }
              }
            };
            document.addEventListener('keydown', trapKeydown, true);
        }catch(e){}
    };

    const isMenuOpen = () => nav.classList.contains('open');

    menuBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (isMenuOpen()) closeMobileMenu();
        else openMobileMenu();
    });

    // Close menu on any link click inside menu
    nav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => closeMobileMenu());
    });

    // Backdrop click closes the menu
    backdrop.addEventListener('click', () => {
        if (isMenuOpen()) closeMobileMenu();
    });

    // ESC closes (desktop + mobile)
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isMenuOpen()) closeMobileMenu();
    });

    // Close on scroll (mobile): prevents "stuck open" menu while reading
    window.addEventListener('scroll', () => {
        if (window.innerWidth <= 900 && isMenuOpen()) closeMobileMenu();
    }, { passive: true });

    // Mobile dropdown UX: keep only one <details> open at a time
    nav.querySelectorAll('details').forEach(d => {
        d.addEventListener('toggle', () => {
            if (!d.open) return;
            nav.querySelectorAll('details').forEach(other => {
                if (other !== d) other.removeAttribute('open');
            });
        });
    });

    // Touch UX: make sure dropdowns open on tap (avoid hover-only behavior on mobile)
    try {
      const isTouch = window.matchMedia && window.matchMedia('(hover: none)').matches;
      if (isTouch) {
        nav.querySelectorAll('details.nav-dd > summary').forEach(sum => {
          sum.addEventListener('click', (ev) => {
            if (window.innerWidth > 900) return;
            ev.preventDefault();
            ev.stopPropagation();
            const d = sum.parentElement;
            if (!d) return;
            const willOpen = !d.hasAttribute('open');
            nav.querySelectorAll('details.nav-dd[open]').forEach(other => {
              if (other !== d) other.removeAttribute('open');
            });
            if (willOpen) d.setAttribute('open', '');
            else d.removeAttribute('open');
          }, true);
        });
      }
    } catch (e) {}
}

// Header scroll
        const header = document.getElementById('header');
        let lastScroll = 0;

        window.addEventListener('scroll', () => {
            if (!header) return;

            const scroll = window.pageYOffset;
            
            if (scroll > 100) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }

            // On mobile, keep header visible (better UX). Also never hide while nav is open.
            const navEl = document.getElementById('nav');
            const navOpen = !!(navEl && navEl.classList.contains('open'));
            const isMobile = window.matchMedia('(max-width: 768px)').matches;

            if (navOpen || isMobile) {
                header.classList.remove('hidden');
            } else {
                if (scroll > lastScroll && scroll > 200) header.classList.add('hidden');
                else header.classList.remove('hidden');
            }

            lastScroll = scroll;
        }, { passive: true });

        // Stats counter
        let statsRun = false;
        const stats = document.querySelectorAll('.stat-num');
        
        const runStats = () => {
            if (statsRun) return;
            statsRun = true;

            stats.forEach(el => {
                const target = parseInt(el.dataset.target);
                let count = 0;
                const duration = 2000;
                const step = target / (duration / 16);
                
                const timer = setInterval(() => {
                    count += step;
                    if (count >= target) {
                        el.textContent = formatNum(target);
                        clearInterval(timer);
                    } else {
                        el.textContent = formatNum(Math.floor(count));
                    }
                }, 16);
            });
        };

        // Observe stats
        const statsSection = document.getElementById('stats');
        if ('IntersectionObserver' in window) {
// Observe stats
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    runStats();
                }
            });
        }, { threshold: 0.3 });

        if (statsSection) observer.observe(statsSection);

                } else {
            // Fallback for very old browsers
            if (statsSection) runStats();
        }
// Initialize map
        // ------------------------------------------------------------
        // Performance: lazy-init the interactive map only when it is
        // close to the viewport (avoids loading Leaflet on first paint).
        // ------------------------------------------------------------

	        // ------------------------------------------------------------
	        // Map implementation (Leaflet + OSM)
	        // Fixes:
	        // 1) initMap / runLeaflet were previously referenced but missing.
	        // 2) Leaflet CSS/JS were being loaded from cdnjs, but the site's
	        //    CSP allows unpkg for styles/scripts.
	        // ------------------------------------------------------------
	        function initMap(){
  try{
    const mapDiv = document.getElementById('map');
    if(!mapDiv) return;
    if(mapDiv.dataset.mapInit === '1') return;
    mapDiv.dataset.mapInit = '1';

    const lat = (mapDiv.dataset.lat || mapDiv.getAttribute('data-lat') || '').trim();
    const lng = (mapDiv.dataset.lng || mapDiv.getAttribute('data-lng') || '').trim();
    const q = (lat && lng) ? (lat + ',' + lng) : '35.692132,50.997906';

    // Lightweight embed (no external JS libs required)
    const iframe = document.createElement('iframe');
    iframe.setAttribute('title', 'Kavico Map');
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.style.border = '0';
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.allowFullscreen = true;
    iframe.src = 'https://www.google.com/maps?q=' + encodeURIComponent(q) + '&output=embed';

    mapDiv.innerHTML = '';
    mapDiv.appendChild(iframe);
    mapDiv.classList.add('map-embed-ready');
  }catch(e){}
}

	        function runLeaflet(){
	            const mapDiv = document.getElementById('map');
	            if (!mapDiv || !(window.L && typeof window.L.map === 'function')) return;

	            // Avoid double-init if another script raced.
	            if (mapDiv._leaflet_map) return;

	            const lat = parseFloat((mapDiv.dataset.lat || "35.691565"));
	            const lng = parseFloat((mapDiv.dataset.lng || "50.997938"));
	            const isFa = (document.documentElement.getAttribute('lang') || 'fa').startsWith('fa');
	            const title = isFa ? 'کارگاه کاویان' : 'Kavian Workshop';
	            const addr  = isFa
	              ? 'اندیشه، بلوار ولایت، خیابان اطلس شرقی، پلاک ۶۴۹'
	              : 'Andisheh, Velayat Blvd, Atlas Sharghi St, No. 649';

	            const map = window.L.map(mapDiv, {
	                scrollWheelZoom: false,
	                dragging: true,
	                tap: true
	            }).setView([lat, lng], 16);

	            window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
	                maxZoom: 19,
	                attribution: '&copy; OpenStreetMap'
	            }).addTo(map);

	            const pulseIcon = window.L.divIcon({
	                className: 'kv-leaflet-divicon',
	                html: '<div class="kv-map-marker" aria-hidden="true"><div class="kv-map-pulse"></div><div class="kv-map-pin"></div></div>',
	                iconSize: [30, 42],
	                iconAnchor: [15, 42],
	                popupAnchor: [0, -38]
	            });

	            window.L.marker([lat, lng], { icon: pulseIcon }).addTo(map)
	              .bindPopup('<strong>' + title + '</strong><br/>' + addr);

	            // Ensure correct sizing after lazy-init.
	            setTimeout(() => { try { map.invalidateSize(); } catch(_e) {} }, 150);
	
	            // Mark as initialized.
	            mapDiv._leaflet_map = map;
	        }
        (function lazyInitMap(){
            const mapDiv = document.getElementById('map');
            if (!mapDiv) return;

            let started = false;
            const start = () => {
                if (started) return;
                started = true;
                try { initMap(); } catch(_e) {}
            };

            // Prefer IO so Leaflet downloads only when user scrolls near the map.
            if ('IntersectionObserver' in window) {
                const obs = new IntersectionObserver((entries) => {
                    for (const entry of entries) {
                        if (entry.isIntersecting) {
                            try { obs.disconnect(); } catch(_e) {}
                            start();
                            break;
                        }
                    }
                }, { rootMargin: '240px 0px', threshold: 0.01 });
                try { obs.observe(mapDiv); } catch(_e) { setTimeout(start, 600); }
            } else {
                // Fallback
                setTimeout(start, 600);
            }
        })();

        // Scroll animations
        const fadeIns = document.querySelectorAll('.fade-in');
        if ('IntersectionObserver' in window) {
// Scroll animations
        const fadeObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('show');
                }
            });
        }, { threshold: 0.1 });

        fadeIns.forEach(el => fadeObserver.observe(el));

                } else {
            fadeIns.forEach(el => el.classList.add('show'));
        }
// FAQ
        document.querySelectorAll('.faq-q').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = btn.parentElement;
                const isOpen = item.classList.contains('open');
                
                document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
                
                if (!isOpen) {
                    item.classList.add('open');
                }
            });
        });

        // Float buttons
const scrollTop = document.getElementById('scrollTop');

window.addEventListener('scroll', () => {
    if (!scrollTop) return;
    const scroll = window.pageYOffset;

    if (scroll > 500) {
        scrollTop.classList.remove('hide');
    } else {
        scrollTop.classList.add('hide');
    }
});

if (scrollTop) {
    scrollTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// Smooth scroll

        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', e => {
                const href = link.getAttribute('href');
                if (href === '#') return;
                
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
// Drag to scroll - Simple and Working
        const sliders = document.querySelectorAll('.slider-track');
        
        sliders.forEach(slider => {
            let isDown = false;
            let startX;
            let scrollLeftPos;

            slider.addEventListener('mousedown', (e) => {
                isDown = true;
                slider.classList.add('active');
                startX = e.pageX - slider.offsetLeft;
                scrollLeftPos = slider.scrollLeft;
            });

            slider.addEventListener('mouseleave', () => {
                isDown = false;
                slider.classList.remove('active');
            });

            slider.addEventListener('mouseup', () => {
                isDown = false;
                slider.classList.remove('active');
            });

            slider.addEventListener('mousemove', (e) => {
                if (!isDown) return;
                e.preventDefault();
                const x = e.pageX - slider.offsetLeft;
                const walk = (x - startX) * 2;
                slider.scrollLeft = scrollLeftPos - walk;
            });

            // Touch support
            let touchStartX = 0;
            let touchScrollLeft = 0;

            slider.addEventListener('touchstart', (e) => {
                touchStartX = e.touches[0].pageX - slider.offsetLeft;
                touchScrollLeft = slider.scrollLeft;
            });

            slider.addEventListener('touchmove', (e) => {
                const x = e.touches[0].pageX - slider.offsetLeft;
                const walk = (x - touchStartX) * 2;
                slider.scrollLeft = touchScrollLeft - walk;
            });
        });

        // Slider Navigation Buttons
        // NOTE: RTL scrollLeft behavior differs across browsers (Chrome/Safari/Firefox)
        // so we normalize scrollLeft to make buttons work everywhere (desktop + mobile).
        const getRtlScrollType = (() => {
            let cached;
            return () => {
                if (cached) return cached;
                const div = document.createElement('div');
                div.style.width = '50px';
                div.style.height = '50px';
                div.style.overflow = 'scroll';
                div.style.direction = 'rtl';
                div.style.position = 'absolute';
                div.style.top = '-9999px';
                div.style.visibility = 'hidden';
                const spacer = document.createElement('div');
          spacer.className = 'scroll-test-spacer';
          div.appendChild(spacer);
document.body.appendChild(div);
                div.scrollLeft = 1;
                if (div.scrollLeft === 0) {
                    cached = 'reverse';
                } else if (div.scrollLeft > 0) {
                    cached = 'default';
                } else {
                    cached = 'negative';
                }
                document.body.removeChild(div);
                return cached;
            };
        })();

        const getNormalizedScrollLeft = (el) => {
            const dir = getComputedStyle(el).direction;
            if (dir !== 'rtl') return el.scrollLeft;
            const type = getRtlScrollType();
            if (type === 'negative') return -el.scrollLeft;
            if (type === 'reverse') return (el.scrollWidth - el.clientWidth) - el.scrollLeft;
            return el.scrollLeft; // default
        };

        const normalizedToActualScrollLeft = (el, normalized) => {
            const dir = getComputedStyle(el).direction;
            if (dir !== 'rtl') return normalized;
            const type = getRtlScrollType();
            if (type === 'negative') return -normalized;
            if (type === 'reverse') return (el.scrollWidth - el.clientWidth) - normalized;
            return normalized;
        };

        window.slideScroll = function(btn, direction) {
            const container = (btn.closest('.slider-container') && btn.closest('.slider-container').querySelector('.slider-track'));
            if (!container) return;

            const step = Math.min(420, Math.max(280, container.clientWidth * 0.9));
            const current = getNormalizedScrollLeft(container);

            // In a horizontal carousel, "next" means move forward in reading order.
            // For LTR: next -> +, prev -> -
            // For RTL: next -> + in normalized space as well.
            const delta = (direction === 'next') ? step : -step;
            const targetNorm = Math.max(0, Math.min(current + delta, container.scrollWidth - container.clientWidth));
            const targetActual = normalizedToActualScrollLeft(container, targetNorm);

            try {
                container.scrollTo({ left: targetActual, behavior: 'smooth' });
            } catch (e) {
                // Older browsers
                container.scrollLeft = targetActual;
            }
        };

        // Auto-scroll for ceramic slider only
        const ceramicSlider = document.querySelector('.ceramic-slider');
        if (ceramicSlider) {
            let scrollPos = 0;
            let isUserScrolling = false;
            let scrollTimeout;

            // Detect user scrolling / interaction
            const markPause = (ms = 2500) => {
                ceramicSlider.dataset.pauseUntil = String(Date.now() + ms);
            };

            ceramicSlider.addEventListener('scroll', () => {
                isUserScrolling = true;
                // Keep scrollPos in sync so we don't "snap back" after user action.
                scrollPos = ceramicSlider.scrollLeft;
                markPause(2500);
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    isUserScrolling = false;
                }, 1000);
            }, { passive: true });

            // Any pointer interaction should pause auto-scroll (especially on mobile).
            ceramicSlider.addEventListener('pointerdown', () => markPause(4000), { passive: true });
            ceramicSlider.addEventListener('touchstart', () => markPause(4000), { passive: true });

            // Auto-scroll function
            function autoScrollCeramic() {
                const pauseUntil = Number(ceramicSlider.dataset.pauseUntil || '0');
                const paused = Date.now() < pauseUntil;

                // Pause while user is interacting or shortly after interactions.
                if (!paused && !ceramicSlider.matches(':hover') && !isUserScrolling) {
                    // Use scrollBy to avoid RTL scrollLeft weirdness across browsers.
                    try {
                        ceramicSlider.scrollBy({ left: 1, behavior: 'auto' });
                    } catch (e) {
                        ceramicSlider.scrollLeft = ceramicSlider.scrollLeft + 1;
                    }

                    // Loop back when reaching the end
                    const maxScroll = ceramicSlider.scrollWidth - ceramicSlider.clientWidth;
                    // Some browsers clamp scrollLeft; use >= maxScroll guard.
                    if (maxScroll > 0 && Math.abs(ceramicSlider.scrollLeft) >= maxScroll) {
                        try {
                            ceramicSlider.scrollTo({ left: 0, behavior: 'smooth' });
                        } catch (e) {
                            ceramicSlider.scrollLeft = 0;
                        }
                    }
                }
                requestAnimationFrame(autoScrollCeramic);
            }

            // Start after 1 second
            setTimeout(() => {
                autoScrollCeramic();
            }, 1000);
        }
    })();

// KAVICO_IMAGE_LAZY: smarter priorities + CLS guards
(function(){
  try{
    document.addEventListener('DOMContentLoaded', ()=>{
      const imgs = document.querySelectorAll('img');
      imgs.forEach(img=>{
        const src = img.getAttribute('src') || '';

        if(!img.hasAttribute('decoding')) img.setAttribute('decoding','async');

        const priority = (img.getAttribute('data-priority') || '').toLowerCase();
        const hasLoading = img.hasAttribute('loading');
        const hasFetch = img.hasAttribute('fetchpriority');

        // Back-compat heuristic: treat hero assets as high priority when nothing is explicitly set
        const looksLikeHero = /(^|\/|-)hero(\.|-|_)/i.test(src) || /hero/i.test(src);

        if(priority === 'high' || (!img.hasAttribute('data-priority') && !hasLoading && looksLikeHero)){
          if(!hasLoading) img.setAttribute('loading','eager');
          if(!hasFetch) img.setAttribute('fetchpriority','high');
        } else {
          if(!hasLoading) img.setAttribute('loading','lazy');
          if(!hasFetch) img.setAttribute('fetchpriority','low');
        }

        img.classList.add('k-img');
        img.addEventListener('load', ()=> img.classList.add('is-loaded'), { once:true });
        if(img.complete) img.classList.add('is-loaded');
      });
    });
  }catch(e){}
})();

// --- v47: Desktop dropdown (details.nav-dd) smart auto-close (outside click / scroll / ESC) ---
(function(){
  var header = document.getElementById('header');
  if (!header) return;

  var dds = Array.prototype.slice.call(header.querySelectorAll('details.nav-dd'));
  if (!dds.length) return;

  function isDesktopFinePointer(){
    try{
      return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }catch(e){
      return (window.innerWidth || 0) >= 900;
    }
  }

  function closeAll(except){
    dds.forEach(function(dd){
      if (except && dd === except) return;
      dd.removeAttribute('open');
    });
  }

  // Keep at most one dropdown open at a time (desktop only)
  dds.forEach(function(dd){
    dd.addEventListener('toggle', function(){
      if (!isDesktopFinePointer()) return;
      if (dd.open) closeAll(dd);
    });
  });

  // Close when clicking outside the header
  function onOutside(ev){
    if (!isDesktopFinePointer()) return;
    var t = ev.target;
    if (!t) return;
    if (!header.contains(t)) closeAll(null);
  }
  document.addEventListener('pointerdown', onOutside, { capture:true });
  document.addEventListener('click', onOutside, { capture:true });

  // Close on scroll (prevents sticky-open dropdown while user scrolls)
  var lastY = window.scrollY || 0;
  window.addEventListener('scroll', function(){
    if (!isDesktopFinePointer()) return;
    var y = window.scrollY || 0;
    if (Math.abs(y - lastY) > 4) closeAll(null);
    lastY = y;
  }, { passive:true });

  // Close on resize / tab switch
  window.addEventListener('resize', function(){ closeAll(null); }, { passive:true });
  document.addEventListener('visibilitychange', function(){ if (document.hidden) closeAll(null); });

  // Close on ESC
  document.addEventListener('keydown', function(e){
    if (!isDesktopFinePointer()) return;
    if (e.key === 'Escape') closeAll(null);
  });

  // Close after clicking a submenu link
  header.addEventListener('click', function(e){
    if (!isDesktopFinePointer()) return;
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (a && a.closest && a.closest('details.nav-dd')) closeAll(null);
  });
})();;

/* v49 (moved to app.ui): page-specific UX modules (portfolio filter + FAQ search/filter) */
(function(){
  'use strict';

  function ready(fn){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function setActiveChip(chips, activeEl){
    chips.forEach(function(btn){
      btn.classList.toggle('is-active', btn === activeEl);
      btn.setAttribute('aria-pressed', btn === activeEl ? 'true' : 'false');
    });
  }

  function initPortfolioFilter(){
    var grid = document.querySelector('[data-portfolio-grid]');
    if (!grid) return;

    var chips = Array.prototype.slice.call(document.querySelectorAll('.filterbar [data-pf]'));
    if (!chips.length) return;

    var countEl = document.querySelector('[data-portfolio-count]');
    var emptyEl = document.querySelector('[data-portfolio-empty]');

    chips.forEach(function(btn){
      btn.setAttribute('aria-pressed', btn.classList.contains('is-active') ? 'true' : 'false');
    });

    function apply(filter){
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.p-card'));
      var shown = 0;

      cards.forEach(function(card){
        try{
          // Make sure it behaves like a link everywhere (some overlays/skins get weird)
          if (!card.getAttribute('role')) card.setAttribute('role','link');
          if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex','0');
        }catch(e){}

        var tags = (card.getAttribute('data-tags') || '')
          .split(',')
          .map(function(s){ return s.trim(); })
          .filter(Boolean);

        var show = (filter === 'all') || tags.indexOf(filter) !== -1;
        card.style.display = show ? '' : 'none';
        if (show) shown += 1;
      });

      if (countEl) countEl.textContent = String(shown);
      if (emptyEl) emptyEl.hidden = (shown !== 0);
    }

    chips.forEach(function(btn){
      btn.addEventListener('click', function(){
        var f = btn.getAttribute('data-pf') || 'all';
        setActiveChip(chips, btn);
        apply(f);
      });
    });

    // initial
    var initBtn = chips.find(function(b){ return b.classList.contains('is-active'); }) || chips[0];
    apply(initBtn.getAttribute('data-pf') || 'all');
  }

  function initFaqTools(){
    var toolbar = document.querySelector('[data-faq-toolbar]');
    var list = document.querySelector('[data-faq-list]');
    if (!toolbar || !list) return;

    var input = document.getElementById('faqSearch');
    var chips = Array.prototype.slice.call(toolbar.querySelectorAll('[data-fcat]'));
    var items = Array.prototype.slice.call(list.querySelectorAll('.faq-item'));

    chips.forEach(function(btn){ btn.setAttribute('aria-pressed', btn.classList.contains('is-active') ? 'true' : 'false'); });

    function currentFilter(){
      var active = chips.find(function(b){ return b.classList.contains('is-active'); });
      return active ? (active.getAttribute('data-fcat') || 'all') : 'all';
    }

    function apply(){
      var q = (input && input.value ? input.value : '').trim().toLowerCase();
      var f = currentFilter();

      items.forEach(function(item){
        var cat = item.getAttribute('data-cat') || 'all';
        var text = (item.innerText || item.textContent || '').toLowerCase();
        var matchQ = !q || text.indexOf(q) !== -1;
        var matchC = (f === 'all') || (cat === f);
        item.style.display = (matchQ && matchC) ? '' : 'none';
      });
    }

    if (input){
      input.addEventListener('input', function(){ apply(); });
      input.addEventListener('keydown', function(e){
        if (e.key === 'Escape'){ input.value = ''; apply(); input.blur(); }
      });
    }

    chips.forEach(function(btn){
      btn.addEventListener('click', function(){
        setActiveChip(chips, btn);
        apply();
      });
    });

    apply();
  }

  ready(function(){
    initPortfolioFilter();
    initFaqTools();
  });
})();


// Safe close of nav <details> dropdowns (avoid ReferenceError when functions are scoped)
