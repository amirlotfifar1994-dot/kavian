/**
 * Kavico Shop Hero Carousel - Professional Edition v2.0
 * 
 * Features:
 * - Cinematic transitions with parallax
 * - Touch/swipe gestures
 * - Keyboard navigation
 * - Auto-play with smart pause
 * - Progress indicator
 * - Lazy loading
 * - Thumbnail navigation
 * - Full accessibility (ARIA)
 * - RTL support
 * 
 * @author Kavico Team
 * @version 2.0.0
 */

(() => {
  'use strict';

  // ================== Configuration ==================
  const CONFIG = {
    autoplayDelay: 6000,        // 6 seconds per slide
    transitionDuration: 800,    // Transition animation duration
    pauseOnHover: true,
    pauseOnFocus: true,
    swipeThreshold: 50,         // Min swipe distance (px)
    parallaxIntensity: 0.3,     // Parallax movement multiplier
    lazyLoadOffset: 1,          // Load next N images
    enableKeyboard: true,
    enableThumbnails: true,
    enableProgressBar: true,
    enableParallax: true,
    easing: 'cubic-bezier(0.4, 0.0, 0.2, 1)', // Material Design easing
  };

  // Allow runtime overrides via window.KAVICO_CAROUSEL_CONFIG
  try {
    const overrides = window.KAVICO_CAROUSEL_CONFIG;
    if (overrides && typeof overrides === 'object') {
      Object.assign(CONFIG, overrides);
    }
  } catch (e) {}

  // ================== Utility Functions ==================
  const Utils = {
    getLang: () => {
      const lang = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
      return lang.startsWith('en') ? 'en' : 'fa';
    },
    t: (key, vars) => {
      const L = Utils.getLang();
      const dict = {
        fa: {
          prev: 'اسلاید قبلی',
          next: 'اسلاید بعدی',
          progress: 'پیشرفت اسلایدر',
          chooseSlide: 'انتخاب اسلاید',
          goTo: 'برو به اسلاید',
          autoplayOn: 'پخش خودکار فعال شد',
          autoplayOff: 'پخش خودکار متوقف شد',
          ready: (n) => `اسلایدر با ${n} اسلاید آماده شد`,
          slideLabel: (i, n) => `اسلاید ${i} از ${n}`,
        },
        en: {
          prev: 'Previous slide',
          next: 'Next slide',
          progress: 'Carousel progress',
          chooseSlide: 'Choose slide',
          goTo: 'Go to slide',
          autoplayOn: 'Autoplay enabled',
          autoplayOff: 'Autoplay paused',
          ready: (n) => `Carousel ready with ${n} slides`,
          slideLabel: (i, n) => `Slide ${i} of ${n}`,
        },
      };
      const entry = (dict[L] && dict[L][key]) || (dict.fa && dict.fa[key]);
      if (typeof entry === 'function') {
        if (vars && typeof vars === 'object') {
          if ('i' in vars && 'n' in vars) return entry(vars.i, vars.n);
          if ('n' in vars) return entry(vars.n);
        }
        return entry(vars);
      }
      return entry;
    },

    // Clamp value between min and max
    clamp: (value, min, max) => Math.min(max, Math.max(min, value)),

    // Debounce function
    debounce: (func, wait) => {
      let timeout;
      return function executedFunction(...args) {
        const later = () => {
          clearTimeout(timeout);
          func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    },

    // Check if element is in viewport
    isInViewport: (element) => {
      const rect = element.getBoundingClientRect();
      return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
      );
    },

    // Get current language direction
    isRTL: () => {
      const dir = document.documentElement.getAttribute('dir');
      const lang = document.documentElement.getAttribute('lang');
      return dir === 'rtl' || lang === 'fa' || lang === 'ar';
    },

    // Announce to screen readers
    announce: (message, priority = 'polite') => {
      const announcer = document.getElementById('carousel-announcer') || (() => {
        const el = document.createElement('div');
        el.id = 'carousel-announcer';
        el.className = 'sr-only';
        el.setAttribute('aria-live', priority);
        el.setAttribute('aria-atomic', 'true');
        document.body.appendChild(el);
        return el;
      })();
      
      announcer.textContent = '';
      setTimeout(() => { announcer.textContent = message; }, 100);
    }
  };

  // ================== Main Carousel Class ==================
  class ShopCarousel {
    constructor(container) {
      // Validation
      if (!container) {
        return;
      }

      this.container = container;
      this.track = container.querySelector('.shopMediaCarousel__track');
      this.slides = Array.from(container.querySelectorAll('.shopMediaCarousel__slide'));
      this.dots = Array.from(container.querySelectorAll('.shopMediaCarousel__dot'));
      
      // Validate required elements
      if (!this.track || !this.slides.length) {
        return;
      }

      // State
      this.currentIndex = 0;
      this.previousIndex = 0;
      this.isAutoPlaying = true;
      this.isPaused = false;
      this.isDragging = false;
      this.isTransitioning = false;
      this.autoplayTimer = null;
      this.progressInterval = null;
      this.touchStartX = 0;
      this.touchStartY = 0;
      this.touchCurrentX = 0;
      this.dragOffset = 0;

      // Initialize
      this.init();
    }

    init() {
      // Setup slides
      this.setupSlides();
      
      // Create controls
      this.createProgressBar();
      this.createNavigationButtons();
      this.createThumbnails();
      
      // Bind events
      this.bindEvents();
      
      // Lazy load images
      this.lazyLoadImages(this.currentIndex);
      
      // Set initial state
      this.goToSlide(0, false);
      
      // Start autoplay
      if (this.isAutoPlaying) {
        this.startAutoplay();
      }

      // Add initialized class
      this.container.classList.add('carousel-initialized');
      
      // Announce to screen readers
      Utils.announce(Utils.t('ready', { n: this.slides.length }), 'polite');
    }

    setupSlides() {
      this.slides.forEach((slide, index) => {
        // Add data attributes
        slide.setAttribute('data-slide-index', index);
        slide.setAttribute('aria-hidden', index !== 0 ? 'true' : 'false');
        
        // Add role
        slide.setAttribute('role', 'group');
        slide.setAttribute('aria-roledescription', 'slide');
        slide.setAttribute('aria-label', Utils.t('slideLabel', { i: index + 1, n: this.slides.length }));

        // Parallax layers
        if (CONFIG.enableParallax) {
          const img = slide.querySelector('img');
          if (img) {
            img
          }
        }
      });
    }

    createProgressBar() {
      if (!CONFIG.enableProgressBar) return;

      const existing = this.container.querySelector('.carousel-progress');
      if (existing) {
        this.progressBar = existing.querySelector('.carousel-progress__fill');
        return;
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'carousel-progress';
      this._progress = wrapper;
      wrapper.setAttribute('role', 'progressbar');
      wrapper.setAttribute('aria-valuemin', '0');
      wrapper.setAttribute('aria-valuemax', '100');
      wrapper.setAttribute('aria-valuenow', '0');
      wrapper.setAttribute('aria-label', Utils.t('progress'));

      const fill = document.createElement('div');
      fill.className = 'carousel-progress__fill';
      
      wrapper.appendChild(fill);
      this.container.appendChild(wrapper);
      
      this.progressBar = fill;
    }

    createNavigationButtons() {
      const existing = this.container.querySelector('.carousel-nav');
      if (existing) return;

      const nav = document.createElement('div');
      nav.className = 'carousel-nav';
      this._nav = nav;
      
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'carousel-nav__btn carousel-nav__btn--prev';
      prevBtn.setAttribute('aria-label', Utils.isRTL() ? Utils.t('next') : Utils.t('prev'));
      prevBtn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="${Utils.isRTL() ? '9 18 15 12 9 6' : '15 18 9 12 15 6'}"></polyline>
        </svg>
      `;
      
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'carousel-nav__btn carousel-nav__btn--next';
      nextBtn.setAttribute('aria-label', Utils.isRTL() ? Utils.t('prev') : Utils.t('next'));
      nextBtn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="${Utils.isRTL() ? '15 18 9 12 15 6' : '9 18 15 12 9 6'}"></polyline>
        </svg>
      `;

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      this.container.appendChild(nav);

      // Event listeners
      prevBtn.addEventListener('click', () => this.prev());
      nextBtn.addEventListener('click', () => this.next());
    }

    createThumbnails() {
      if (!CONFIG.enableThumbnails || this.dots.length) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'carousel-thumbnails';
      this._thumbs = wrapper;
      wrapper.setAttribute('role', 'tablist');
      wrapper.setAttribute('aria-label', Utils.t('chooseSlide'));

      this.slides.forEach((slide, index) => {
        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'carousel-thumbnails__item';
        thumb.setAttribute('role', 'tab');
        thumb.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
        thumb.setAttribute('aria-controls', `slide-${index}`);
        thumb.setAttribute('aria-label', `${Utils.t('goTo')} ${index + 1}`);
        thumb.setAttribute('data-slide-index', index);

        // Try to get thumbnail from slide
        const img = slide.querySelector('img');
        if (img && img.src) {
          const thumbImg = document.createElement('img');
          thumbImg.src = img.src;
          thumbImg.alt = '';
          thumbImg.loading = 'lazy';
          thumb.appendChild(thumbImg);
        } else {
          thumb.textContent = index + 1;
        }

        thumb.addEventListener('click', () => {
          this.goToSlide(index);
          this.pauseAutoplay();
          this.resumeAutoplayAfterDelay();
        });

        wrapper.appendChild(thumb);
      });

      this.container.appendChild(wrapper);
      this.dots = Array.from(wrapper.querySelectorAll('.carousel-thumbnails__item'));
    }

    bindEvents() {
      // Bind handlers once so destroy() can remove listeners safely
      this._onTouchStart = this._onTouchStart || this.handleTouchStart.bind(this);
      this._onTouchMove = this._onTouchMove || this.handleTouchMove.bind(this);
      this._onTouchEnd = this._onTouchEnd || this.handleTouchEnd.bind(this);
      this._onMouseDown = this._onMouseDown || this.handleMouseDown.bind(this);
      this._onMouseMove = this._onMouseMove || this.handleMouseMove.bind(this);
      this._onMouseUp = this._onMouseUp || this.handleMouseUp.bind(this);
      this._onKeyDown = this._onKeyDown || this.handleKeyDown.bind(this);
      this._onVisibilityChange = this._onVisibilityChange || (() => {
        if (document.hidden) {
          this.pauseAutoplay();
        } else if (this.isAutoPlaying && !this.isPaused) {
          this.startAutoplay();
        }
      });
      this._onResize = this._onResize || Utils.debounce(() => this.updateLayout(), 250);
      this._onMouseEnter = this._onMouseEnter || (() => this.pauseAutoplay());
      this._onMouseLeave = this._onMouseLeave || (() => this.resumeAutoplayAfterDelay());
      this._onFocusIn = this._onFocusIn || (() => this.pauseAutoplay());
      this._onFocusOut = this._onFocusOut || (() => this.resumeAutoplayAfterDelay());

      // Touch events
      this.container.addEventListener('touchstart', this._onTouchStart, { passive: true });
      this.container.addEventListener('touchmove', this._onTouchMove, { passive: false });
      this.container.addEventListener('touchend', this._onTouchEnd, { passive: true });

      // Mouse events for drag
      this.container.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('mousemove', this._onMouseMove);
      window.addEventListener('mouseup', this._onMouseUp);

      // Keyboard navigation
      if (CONFIG.enableKeyboard) {
        this.container.addEventListener('keydown', this._onKeyDown);
        this.container.setAttribute('tabindex', '0');
      }

      // Pause on hover/focus
      if (CONFIG.pauseOnHover) {
        this.container.addEventListener('mouseenter', this._onMouseEnter);
        this.container.addEventListener('mouseleave', this._onMouseLeave);
      }

      if (CONFIG.pauseOnFocus) {
        this.container.addEventListener('focusin', this._onFocusIn);
        this.container.addEventListener('focusout', this._onFocusOut);
      }

      // Visibility change
      document.addEventListener('visibilitychange', this._onVisibilityChange);

      // Resize handler
      window.addEventListener('resize', this._onResize);

      // Dot clicks
      this.dots.forEach((dot, index) => {
        if (!dot.hasAttribute('data-bound')) {
          dot.addEventListener('click', (e) => {
            e.preventDefault();
            this.goToSlide(index);
            this.pauseAutoplay();
            this.resumeAutoplayAfterDelay();
          });
          dot.setAttribute('data-bound', 'true');
        }
      });
    }

    // ================== Touch/Drag Handlers ==================
    handleTouchStart(e) {
      if (this.isTransitioning) return;
      
      const touch = e.touches[0];
      this.touchStartX = touch.clientX;
      this.touchStartY = touch.clientY;
      this.isDragging = true;
      
      this.pauseAutoplay();
      this.container.classList.add('is-dragging');
    }

    handleTouchMove(e) {
      if (!this.isDragging || this.isTransitioning) return;
      
      const touch = e.touches[0];
      this.touchCurrentX = touch.clientX;
      const touchCurrentY = touch.clientY;
      
      const deltaX = this.touchCurrentX - this.touchStartX;
      const deltaY = touchCurrentY - this.touchStartY;
      
      // Prevent vertical scroll if horizontal swipe
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        e.preventDefault();
        
        // Apply drag offset
        const direction = Utils.isRTL() ? -1 : 1;
        this.dragOffset = deltaX * direction;
        
        const maxOffset = this.container.offsetWidth * 0.3;
        this.dragOffset = Utils.clamp(this.dragOffset, -maxOffset, maxOffset);
        
        const currentTranslate = -this.currentIndex * 100;
        const dragPercent = (this.dragOffset / this.container.offsetWidth) * 100;
        
        this.track.style.transition = 'none';
        this.track.style.transform = `translateX(${currentTranslate + dragPercent}%)`;
      }
    }

    handleTouchEnd(e) {
      if (!this.isDragging) return;
      
      this.isDragging = false;
      this.container.classList.remove('is-dragging');
      
      const deltaX = this.touchCurrentX - this.touchStartX;
      const direction = Utils.isRTL() ? -1 : 1;
      const swipeDistance = deltaX * direction;
      
      this.track.style.transition = '';
      
      if (Math.abs(swipeDistance) > CONFIG.swipeThreshold) {
        if (swipeDistance > 0) {
          this.prev();
        } else {
          this.next();
        }
      } else {
        // Snap back
        this.goToSlide(this.currentIndex, true);
      }
      
      this.dragOffset = 0;
      this.touchStartX = 0;
      this.touchCurrentX = 0;
      
      this.resumeAutoplayAfterDelay(3000);
    }

    handleMouseDown(e) {
      // Only for desktop drag
      if (e.button !== 0 || window.innerWidth < 768) return;
      
      this.touchStartX = e.clientX;
      this.isDragging = true;
      this.pauseAutoplay();
      this.container.classList.add('is-dragging');
      e.preventDefault();
    }

    handleMouseMove(e) {
      if (!this.isDragging || window.innerWidth < 768) return;
      
      this.touchCurrentX = e.clientX;
      const deltaX = this.touchCurrentX - this.touchStartX;
      const direction = Utils.isRTL() ? -1 : 1;
      
      this.dragOffset = deltaX * direction;
      const maxOffset = this.container.offsetWidth * 0.3;
      this.dragOffset = Utils.clamp(this.dragOffset, -maxOffset, maxOffset);
      
      const currentTranslate = -this.currentIndex * 100;
      const dragPercent = (this.dragOffset / this.container.offsetWidth) * 100;
      
      this.track.style.transition = 'none';
      this.track.style.transform = `translateX(${currentTranslate + dragPercent}%)`;
    }

    handleMouseUp(e) {
      if (!this.isDragging || window.innerWidth < 768) return;
      
      this.isDragging = false;
      this.container.classList.remove('is-dragging');
      
      const deltaX = this.touchCurrentX - this.touchStartX;
      const direction = Utils.isRTL() ? -1 : 1;
      const swipeDistance = deltaX * direction;
      
      this.track.style.transition = '';
      
      if (Math.abs(swipeDistance) > CONFIG.swipeThreshold) {
        if (swipeDistance > 0) {
          this.prev();
        } else {
          this.next();
        }
      } else {
        this.goToSlide(this.currentIndex, true);
      }
      
      this.dragOffset = 0;
      this.resumeAutoplayAfterDelay(3000);
    }

    // ================== Keyboard Navigation ==================
    handleKeyDown(e) {
      if (this.isTransitioning) return;

      const rtl = Utils.isRTL();
      
      switch(e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          rtl ? this.next() : this.prev();
          this.pauseAutoplay();
          this.resumeAutoplayAfterDelay();
          break;
          
        case 'ArrowRight':
          e.preventDefault();
          rtl ? this.prev() : this.next();
          this.pauseAutoplay();
          this.resumeAutoplayAfterDelay();
          break;
          
        case 'Home':
          e.preventDefault();
          this.goToSlide(0);
          this.pauseAutoplay();
          this.resumeAutoplayAfterDelay();
          break;
          
        case 'End':
          e.preventDefault();
          this.goToSlide(this.slides.length - 1);
          this.pauseAutoplay();
          this.resumeAutoplayAfterDelay();
          break;
          
        case ' ':
        case 'Enter':
          e.preventDefault();
          this.toggleAutoplay();
          break;
      }
    }

    // ================== Navigation Methods ==================
    next() {
      const nextIndex = (this.currentIndex + 1) % this.slides.length;
      this.goToSlide(nextIndex);
    }

    prev() {
      const prevIndex = (this.currentIndex - 1 + this.slides.length) % this.slides.length;
      this.goToSlide(prevIndex);
    }

    goToSlide(index, animate = true) {
      if (index === this.currentIndex || this.isTransitioning) return;
      if (index < 0 || index >= this.slides.length) return;

      this.previousIndex = this.currentIndex;
      this.currentIndex = index;
      this.isTransitioning = true;

      // Update track position
      const translateX = -index * 100;
      
      if (animate) {
        this.track.style.transition = `transform ${CONFIG.transitionDuration}ms ${CONFIG.easing}`;
      } else {
        this.track.style.transition = 'none';
      }
      
      this.track.style.transform = `translateX(${translateX}%)`;

      // Update slides
      this.updateSlides();

      // Update dots
      this.updateDots();

      // Lazy load
      this.lazyLoadImages(index);

      // Parallax effect
      if (CONFIG.enableParallax && animate) {
        this.applyParallax();
      }

      // Reset transition flag after animation
      setTimeout(() => {
        this.isTransitioning = false;
        this.track.style.transition = '';
      }, animate ? CONFIG.transitionDuration : 0);

      // Announce change
      Utils.announce(Utils.t('slideLabel', { i: index + 1, n: this.slides.length }), 'polite');

      // Dispatch custom event
      this.container.dispatchEvent(new CustomEvent('slideChange', {
        detail: { 
          currentIndex: this.currentIndex, 
          previousIndex: this.previousIndex 
        }
      }));
    }

    updateSlides() {
      this.slides.forEach((slide, index) => {
        const isActive = index === this.currentIndex;
        const isPrev = index === this.previousIndex;
        
        slide.classList.toggle('is-active', isActive);
        slide.classList.toggle('is-prev', isPrev);
        slide.setAttribute('aria-hidden', !isActive ? 'true' : 'false');
        
        // Animation classes
        if (isActive) {
          slide.classList.add('slide-enter');
          setTimeout(() => slide.classList.add('slide-enter-active'), 10);
        } else if (isPrev) {
          slide.classList.add('slide-exit');
          setTimeout(() => {
            slide.classList.remove('slide-exit', 'slide-enter', 'slide-enter-active');
          }, CONFIG.transitionDuration);
        }
      });
    }

    updateDots() {
      this.dots.forEach((dot, index) => {
        const isActive = index === this.currentIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        dot.setAttribute('tabindex', isActive ? '0' : '-1');
      });
    }

    // ================== Parallax Effect ==================
    applyParallax() {
      const prevSlide = this.slides[this.previousIndex];
      const currentSlide = this.slides[this.currentIndex];
      
      if (!prevSlide || !currentSlide) return;

      const prevImg = prevSlide.querySelector('img');
      const currentImg = currentSlide.querySelector('img');

      if (prevImg) {
        prevImg.style.transition = `transform ${CONFIG.transitionDuration}ms ${CONFIG.easing}`;
        const offset = (this.currentIndex > this.previousIndex ? -1 : 1) * 30;
        prevImg.style.transform = `translateX(${offset * CONFIG.parallaxIntensity}px) scale(1.05)`;
        
        setTimeout(() => {
          prevImg.style.transform = '';
        }, CONFIG.transitionDuration);
      }

      if (currentImg) {
        const offset = (this.currentIndex > this.previousIndex ? 1 : -1) * 30;
        currentImg.style.transform = `translateX(${offset}px) scale(1.05)`;
        currentImg.style.transition = `transform ${CONFIG.transitionDuration}ms ${CONFIG.easing}`;
        
        setTimeout(() => {
          currentImg.style.transform = 'scale(1)';
        }, 50);
      }
    }

    // ================== Lazy Loading ==================
    lazyLoadImages(centerIndex) {
      const loadRange = CONFIG.lazyLoadOffset;
      
      for (let i = -loadRange; i <= loadRange; i++) {
        const index = (centerIndex + i + this.slides.length) % this.slides.length;
        const slide = this.slides[index];
        
        if (!slide) continue;
        
        const img = slide.querySelector('img[data-src]');
        if (img && img.getAttribute('data-src')) {
          img.src = img.getAttribute('data-src');
          img.removeAttribute('data-src');
          
          img.addEventListener('load', () => {
            img.classList.add('loaded');
          }, { once: true });
        }

        // Load background images
        const bgElements = slide.querySelectorAll('[data-bg]');
        bgElements.forEach(el => {
          const bgUrl = el.getAttribute('data-bg');
          if (bgUrl) {
            el.style.backgroundImage = `url(${bgUrl})`;
            el.removeAttribute('data-bg');
          }
        });
      }
    }

    // ================== Autoplay Methods ==================
    startAutoplay() {
      if (!this.isAutoPlaying || this.isPaused) return;
      
      this.stopAutoplay(); // Clear any existing timer
      
      // Progress bar animation
      if (this.progressBar) {
        this.startProgressBar();
      }
      
      this.autoplayTimer = setTimeout(() => {
        this.next();
        this.startAutoplay();
      }, CONFIG.autoplayDelay);
    }

    stopAutoplay() {
      if (this.autoplayTimer) {
        clearTimeout(this.autoplayTimer);
        this.autoplayTimer = null;
      }
      
      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = null;
      }
      
      if (this.progressBar) {
        this.progressBar.style.transition = 'none';
        this.progressBar.style.transform = 'scaleX(0)';
      }
    }

    pauseAutoplay() {
      this.isPaused = true;
      this.stopAutoplay();
      this.container.classList.add('is-paused');
    }

    resumeAutoplay() {
      this.isPaused = false;
      this.container.classList.remove('is-paused');
      if (this.isAutoPlaying) {
        this.startAutoplay();
      }
    }

    resumeAutoplayAfterDelay(delay = 4000) {
      setTimeout(() => {
        if (!this.isDragging) {
          this.resumeAutoplay();
        }
      }, delay);
    }

    toggleAutoplay() {
      if (this.isPaused) {
        this.resumeAutoplay();
        Utils.announce(Utils.t('autoplayOn'), 'polite');
      } else {
        this.pauseAutoplay();
        Utils.announce(Utils.t('autoplayOff'), 'polite');
      }
    }

    startProgressBar() {
      if (!this.progressBar) return;
      
      const wrapper = this.progressBar.parentElement;
      wrapper.setAttribute('aria-valuenow', '0');
      
      this.progressBar.style.transition = 'none';
      this.progressBar.style.transform = 'scaleX(0)';
      
      requestAnimationFrame(() => {
        this.progressBar.style.transition = `transform ${CONFIG.autoplayDelay}ms linear`;
        this.progressBar.style.transform = 'scaleX(1)';
      });
      
      // Update aria-valuenow progressively
      let progress = 0;
      const updateInterval = 100;
      const increment = (updateInterval / CONFIG.autoplayDelay) * 100;
      
      this.progressInterval = setInterval(() => {
        progress += increment;
        if (progress >= 100) {
          progress = 100;
          clearInterval(this.progressInterval);
        }
        wrapper.setAttribute('aria-valuenow', Math.round(progress));
      }, updateInterval);
    }

    // ================== Layout Update ==================
    // ================== Layout Update ==================
    updateLayout() {
      // Keep track position correct on resize without triggering transition logic
      if (!this.track) return;
      const translateX = -this.currentIndex * 100;
      this.track.style.transition = 'none';
      this.track.style.transform = `translateX(${translateX}%)`;
      if (CONFIG.enableParallax) {
        try { this.applyParallax(); } catch(e) {}
      }
      requestAnimationFrame(() => {
        if (this.track) this.track.style.transition = '';
      });
    }

    destroy() {
      this.stopAutoplay();
      try { clearInterval(this.progressInterval); } catch(e) {}

      // Remove event listeners (safe cleanup)
      if (this._onTouchStart) this.container.removeEventListener('touchstart', this._onTouchStart);
      if (this._onTouchMove) this.container.removeEventListener('touchmove', this._onTouchMove);
      if (this._onTouchEnd) this.container.removeEventListener('touchend', this._onTouchEnd);

      if (this._onMouseDown) this.container.removeEventListener('mousedown', this._onMouseDown);
      if (this._onMouseMove) window.removeEventListener('mousemove', this._onMouseMove);
      if (this._onMouseUp) window.removeEventListener('mouseup', this._onMouseUp);

      if (this._onKeyDown) this.container.removeEventListener('keydown', this._onKeyDown);

      if (this._onVisibilityChange) document.removeEventListener('visibilitychange', this._onVisibilityChange);
      if (this._onResize) window.removeEventListener('resize', this._onResize);

      if (this._onMouseEnter) this.container.removeEventListener('mouseenter', this._onMouseEnter);
      if (this._onMouseLeave) this.container.removeEventListener('mouseleave', this._onMouseLeave);
      if (this._onFocusIn) this.container.removeEventListener('focusin', this._onFocusIn);
      if (this._onFocusOut) this.container.removeEventListener('focusout', this._onFocusOut);

      // Remove UI elements created by the carousel
      try {
        if (this._nav && this._nav.parentNode) this._nav.parentNode.removeChild(this._nav);
        if (this._progress && this._progress.parentNode) this._progress.parentNode.removeChild(this._progress);
        if (this._thumbs && this._thumbs.parentNode) this._thumbs.parentNode.removeChild(this._thumbs);
      } catch (e) {}

      // Clean up markers
      this.container.classList.remove('carousel-initialized');
      this.container.removeAttribute('tabindex');
      this.container.removeAttribute('data-carousel-initialized');
      try { delete this.container.__carouselInstance; } catch(e) {}
    }
  }

  // ================== Auto-Initialize ==================
  const initCarousels = () => {
    const containers = document.querySelectorAll('[data-carousel="shopMedia"]');
    
    if (!containers.length) {
      return;
    }

    containers.forEach(container => {
      // Prevent double initialization
      if (container.hasAttribute('data-carousel-initialized')) return;
      
      try {
        const carousel = new ShopCarousel(container);
        container.setAttribute('data-carousel-initialized', 'true');
        
        // Store instance for external access
        container.__carouselInstance = carousel;
        
      } catch(error) {
      }
    });
  };

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCarousels, { once: true });
  } else {
    initCarousels();
  }

  // Expose to window for manual control if needed
  window.ShopCarousel = ShopCarousel;

})();