/**
 * ============================================================
 * STUDIO GOBO — Main JavaScript
 * js/main.js
 *
 * Deljeni JS koji se učitava na svim stranicama.
 * Specifična logika za svaku stranicu može se dodati
 * u inline <script> blokove u odgovarajućim HTML fajlovima.
 * ============================================================
 */

'use strict';

/* ================================================================
   1. NAV — scroll klasa + mobile toggle
   ================================================================ */
(function initNav() {
  const nav    = document.getElementById('main-nav');
  const toggle = document.getElementById('nav-toggle');
  if (!nav) return;

  // Scrolled state
  const onScroll = () => {
    nav.classList.toggle('nav--scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // inicijalno stanje

  // Mobile toggle
  if (toggle) {
    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('nav--open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Zatvori na klik linka
    nav.querySelectorAll('.nav__link').forEach(link => {
      link.addEventListener('click', closeNav);
    });

    // Zatvori na klik izvan nav-a
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('nav--open') && !nav.contains(e.target)) {
        closeNav();
      }
    });

    // Zatvori na ESC
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('nav--open')) {
        closeNav();
        toggle.focus();
      }
    });
  }

  function closeNav() {
    nav.classList.remove('nav--open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
})();


/* ================================================================
   2. FOOTER — dinamička godina
   ================================================================ */
(function initFooterYear() {
  const el = document.getElementById('current-year');
  if (el) el.textContent = new Date().getFullYear();
})();


/* ================================================================
   3. SCROLL REVEAL — IntersectionObserver
   ================================================================ */
(function initScrollReveal() {
  // Dodaj CSS za reveal ako već nije u components.css
  // (guard — ne dodajemo duplo)
  if (!document.querySelector('[data-reveal-styles]')) {
    const style = document.createElement('style');
    style.setAttribute('data-reveal-styles', '');
    style.textContent = `
      .reveal {
        opacity: 0;
        transform: translateY(22px);
        transition: opacity 0.65s cubic-bezier(0.25, 0.46, 0.45, 0.94),
                    transform 0.65s cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }
      .reveal--visible {
        opacity: 1;
        transform: none;
      }
    `;
    document.head.appendChild(style);
  }

  // Selektori koji se reveal-uju na svim stranicama
  const REVEAL_SELECTORS = [
    '.intro__item',
    '.space__content',
    '.space__media',
    '.portfolio-preview__item',
    '.pricing-card',
    '.quote-strip blockquote',
    '.testimonial',
    '.stat',
    '.card',
    '.section-header',
    '[data-reveal]',  // manuelni trigger — dodaj data-reveal na bilo koji element
  ].join(', ');

  const targets = document.querySelectorAll(REVEAL_SELECTORS);
  if (!targets.length) return;

  targets.forEach((el, i) => {
    el.classList.add('reveal');
    // Stagger efekat unutar grupe (max 4 elementa u nizu)
    el.style.transitionDelay = `${(i % 4) * 80}ms`;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal--visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.1,
      rootMargin: '0px 0px -40px 0px',
    }
  );

  targets.forEach(el => observer.observe(el));
})();


/* ================================================================
   4. ACCORDION — generički
   ================================================================ */
(function initAccordion() {
  const items = document.querySelectorAll('.accordion__item');
  if (!items.length) return;

  items.forEach(item => {
    const trigger = item.querySelector('.accordion__trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('accordion__item--open');

      // Zatvori sve ostale (one-at-a-time) — opcionalno
      items.forEach(other => {
        if (other !== item) {
          other.classList.remove('accordion__item--open');
          const otherTrigger = other.querySelector('.accordion__trigger');
          if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        }
      });

      item.classList.toggle('accordion__item--open', !isOpen);
      trigger.setAttribute('aria-expanded', String(!isOpen));
    });
  });
})();


/* ================================================================
   5. TAG FILTER — za portfolio i ostale filtrirane grids
   ================================================================ */
(function initTagFilter() {
  const tagLists = document.querySelectorAll('[data-filter-list]');
  if (!tagLists.length) return;

  tagLists.forEach(tagList => {
    const targetId   = tagList.dataset.filterList;
    const targetGrid = document.getElementById(targetId);
    if (!targetGrid) return;

    const tags = tagList.querySelectorAll('[data-filter]');

    tags.forEach(tag => {
      tag.addEventListener('click', () => {
        // Aktivni tag
        tags.forEach(t => t.classList.remove('tag--active'));
        tag.classList.add('tag--active');

        const filter = tag.dataset.filter;

        // Filter items
        const items = targetGrid.querySelectorAll('[data-category]');
        items.forEach(item => {
          const match = filter === 'sve' || item.dataset.category === filter;
          item.style.opacity    = match ? '1' : '0.25';
          item.style.pointerEvents = match ? '' : 'none';
          item.style.transform  = match ? '' : 'scale(0.97)';
          item.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        });
      });
    });
  });
})();


/* ================================================================
   6. TOAST NOTIFICATIONS
   ================================================================ */
window.StudioGobo = window.StudioGobo || {};

window.StudioGobo.toast = function (message, type = 'success', duration = 4000) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');

  const icon = type === 'success' ? '✓' : '✕';
  toast.innerHTML = `<span>${icon}</span> ${message}`;
  document.body.appendChild(toast);

  // Trigger transition
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('toast--visible'));
  });

  setTimeout(() => {
    toast.classList.remove('toast--visible');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
  }, duration);
};


/* ================================================================
   7. LAZY LOAD IMAGES — native loading="lazy" + polyfill guard
   ================================================================ */
(function initLazyImages() {
  // Native lazy loading je podržano u svim modernim browserima.
  // Ovaj modul samo dodaje 'loaded' klasu kada se slika učita
  // za potrebe CSS fade-in efekata.
  const images = document.querySelectorAll('img[loading="lazy"]');

  images.forEach(img => {
    if (img.complete) {
      img.classList.add('loaded');
    } else {
      img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
    }
  });
})();


/* ================================================================
   8. ACTIVE NAV LINK — auto-highlight na osnovu URL-a
   ================================================================ */
(function initActiveNavLink() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks    = document.querySelectorAll('.nav__link');

  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('nav__link--active');
    } else {
      link.classList.remove('nav__link--active');
    }
  });
})();