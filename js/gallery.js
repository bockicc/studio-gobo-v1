/**
 * ============================================================
 * STUDIO GOBO — Gallery & Lightbox
 * js/gallery.js
 *
 * Funkcionalnosti:
 *  1. Masonry grid filter (tag → data-category)
 *  2. Lightbox sa navigacijom između vidljivih stavki
 *  3. Zatvaranje na Escape i klik van slike
 *  4. Keyboard navigacija (← →)
 *  5. Aria atributi za pristupačnost
 * ============================================================
 */

'use strict';

/* ================================================================
   GALLERY MODULE
   ================================================================ */
const Gallery = (function () {

  /* ── Konfigurisani selektori ──────────────────────────────── */
  const CONFIG = {
    filterList:      '[data-filter-list]',      // wrapper sa tag dugmadima
    filterBtn:       '[data-filter]',            // svako filter dugme
    filterTarget:    'portfolio-grid',           // id grida
    gridItem:        '.portfolio-item',          // svaka stavka grida
    hiddenClass:     'portfolio-item--hidden',   // sakrivena stavka
    visibleCount:    '#visible-count',           // span sa brojem
    emptyState:      '#portfolio-empty',         // empty state element

    lightbox:        '#lightbox',
    lightboxClose:   '#lightbox-close',
    lightboxPrev:    '#lightbox-prev',
    lightboxNext:    '#lightbox-next',
    lightboxTitle:   '#lightbox-title',
    lightboxCat:     '#lightbox-category',
    lightboxImgWrap: '#lightbox-img-wrap',
    lightboxOpenCls: 'lightbox--open',
  };

  /* ── State ────────────────────────────────────────────────── */
  let currentIndex  = 0;
  let activeFilter  = 'sve';
  let allItems      = [];       // NodeList → Array svih grid stavki
  let visibleItems  = [];       // Array samo trenutno vidljivih

  /* ── DOM refs ─────────────────────────────────────────────── */
  let lightboxEl, closeBtn, prevBtn, nextBtn,
      titleEl, catEl, imgWrapEl;


  /* ================================================================
     FILTER
     ================================================================ */
  function initFilter() {
    const tagListEl = document.querySelector(CONFIG.filterList);
    const grid      = document.getElementById(CONFIG.filterTarget);
    if (!tagListEl || !grid) return;

    allItems = Array.from(grid.querySelectorAll(CONFIG.gridItem));

    const filterBtns = tagListEl.querySelectorAll(CONFIG.filterBtn);

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        /* Aktivna klasa i aria-pressed */
        filterBtns.forEach(b => {
          b.classList.remove('tag--active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('tag--active');
        btn.setAttribute('aria-pressed', 'true');

        activeFilter = btn.dataset.filter || 'sve';
        applyFilter(activeFilter);
      });
    });

    /* Inicijalni state */
    updateVisibleItems();
    updateCount();
  }

  function applyFilter(filter) {
    allItems.forEach(item => {
      const match = filter === 'sve' || item.dataset.category === filter;
      item.classList.toggle(CONFIG.hiddenClass, !match);

      /* CSS transition podrška — reset transform */
      if (match) {
        item.style.opacity    = '';
        item.style.transform  = '';
        item.style.pointerEvents = '';
      }
    });

    updateVisibleItems();
    updateCount();
    updateEmptyState();
  }

  function updateVisibleItems() {
    visibleItems = allItems.filter(
      item => !item.classList.contains(CONFIG.hiddenClass)
    );
  }

  function updateCount() {
    const countEl = document.querySelector(CONFIG.visibleCount);
    if (countEl) countEl.textContent = visibleItems.length;
  }

  function updateEmptyState() {
    const emptyEl = document.querySelector(CONFIG.emptyState);
    if (!emptyEl) return;
    emptyEl.hidden = visibleItems.length > 0;
  }


  /* ================================================================
     LIGHTBOX
     ================================================================ */
  function initLightbox() {
    lightboxEl = document.querySelector(CONFIG.lightbox);
    closeBtn   = document.querySelector(CONFIG.lightboxClose);
    prevBtn    = document.querySelector(CONFIG.lightboxPrev);
    nextBtn    = document.querySelector(CONFIG.lightboxNext);
    titleEl    = document.querySelector(CONFIG.lightboxTitle);
    catEl      = document.querySelector(CONFIG.lightboxCat);
    imgWrapEl  = document.querySelector(CONFIG.lightboxImgWrap);

    if (!lightboxEl) return;

    /* Klik na portfolio stavke */
    document.addEventListener('click', (e) => {
      const item = e.target.closest(CONFIG.gridItem);
      if (!item) return;
      if (item.classList.contains(CONFIG.hiddenClass)) return;

      const idx = visibleItems.indexOf(item);
      if (idx === -1) return;

      openLightbox(idx);
    });

    /* Keyboard na grid stavkama */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const item = document.activeElement?.closest(CONFIG.gridItem);
        if (!item || item.classList.contains(CONFIG.hiddenClass)) return;
        e.preventDefault();
        const idx = visibleItems.indexOf(item);
        if (idx !== -1) openLightbox(idx);
      }
    });

    /* Kontrole lightbox-a */
    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn)  prevBtn.addEventListener('click',  () => navigate(-1));
    if (nextBtn)  nextBtn.addEventListener('click',  () => navigate(1));

    /* Klik na overlay (van inner elementa) */
    lightboxEl.addEventListener('click', (e) => {
      if (e.target === lightboxEl) closeLightbox();
    });

    /* Globalni keyboard */
    document.addEventListener('keydown', (e) => {
      if (!lightboxEl.classList.contains(CONFIG.lightboxOpenCls)) return;
      switch (e.key) {
        case 'Escape':     closeLightbox();  break;
        case 'ArrowLeft':  navigate(-1);     break;
        case 'ArrowRight': navigate(1);      break;
      }
    });
  }

  /* ── Otvori lightbox ────────────────────────────────────── */
  function openLightbox(index) {
    updateVisibleItems(); // Osiguraj svežu listu
    currentIndex = clamp(index, 0, visibleItems.length - 1);

    renderSlide(currentIndex);

    lightboxEl.classList.add(CONFIG.lightboxOpenCls);
    lightboxEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    /* Fokus na close dugme */
    requestAnimationFrame(() => {
      if (closeBtn) closeBtn.focus();
    });
  }

  /* ── Zatvori lightbox ───────────────────────────────────── */
  function closeLightbox() {
    lightboxEl.classList.remove(CONFIG.lightboxOpenCls);
    lightboxEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    /* Vrati fokus na kliknuti item */
    const activeItem = visibleItems[currentIndex];
    if (activeItem) activeItem.focus();

    /* Počisti img kako bi se oslobodila memorija */
    setTimeout(() => {
      if (imgWrapEl) imgWrapEl.innerHTML = buildPlaceholder('', '');
    }, 300);
  }

  /* ── Navigacija ─────────────────────────────────────────── */
  function navigate(dir) {
    updateVisibleItems();
    if (!visibleItems.length) return;

    currentIndex = (currentIndex + dir + visibleItems.length) % visibleItems.length;
    renderSlide(currentIndex);
  }

  /* ── Render jednog slajda ───────────────────────────────── */
  function renderSlide(index) {
    const item = visibleItems[index];
    if (!item) return;

    const title    = item.dataset.title    || 'Studio Gobo';
    const category = item.dataset.category || '';
    const catLabel = capitalize(category);

    /* Tekst */
    if (titleEl) titleEl.textContent = title;
    if (catEl)   catEl.textContent   = catLabel;

    /* Slika ili placeholder */
    if (imgWrapEl) {
      const imgEl = item.querySelector('img');

      if (imgEl && imgEl.src && !imgEl.src.endsWith('about:blank')) {
        imgWrapEl.innerHTML = `
          <img
            src="${escapeHtml(imgEl.src)}"
            alt="${escapeHtml(imgEl.alt || title)}"
            style="width:100%; max-height:82vh; object-fit:contain; display:block;"
          />`;
      } else {
        imgWrapEl.innerHTML = buildPlaceholder(title, catLabel);
      }
    }

    /* Prev/Next vidljivost kad postoji samo jedna slika */
    const single = visibleItems.length <= 1;
    if (prevBtn) prevBtn.style.visibility = single ? 'hidden' : '';
    if (nextBtn) nextBtn.style.visibility = single ? 'hidden' : '';

    /* Aria live announcement za screen readere */
    announce(`${title}, ${currentIndex + 1} od ${visibleItems.length}`);
  }

  /* ── Placeholder HTML ───────────────────────────────────── */
  function buildPlaceholder(title, cat) {
    return `
      <div style="
        width:100%;
        aspect-ratio:4/3;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        gap:12px;
        background:linear-gradient(135deg,#2a2522 0%,#1e1b18 100%);
      ">
        <p style="
          font-size:0.7rem;
          letter-spacing:0.2em;
          text-transform:uppercase;
          color:rgba(250,249,246,0.3);
        ">${escapeHtml(cat)}</p>
        <p style="
          font-family:'Cormorant Garamond',Georgia,serif;
          font-size:1.5rem;
          font-style:italic;
          color:rgba(250,249,246,0.6);
        ">${escapeHtml(title)}</p>
      </div>`;
  }


  /* ================================================================
     HELPERS
     ================================================================ */
  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;')
      .replace(/'/g,  '&#039;');
  }

  /* Aria live region za screen readere */
  let ariaLive;
  function announce(msg) {
    if (!ariaLive) {
      ariaLive = document.createElement('div');
      ariaLive.setAttribute('aria-live', 'polite');
      ariaLive.setAttribute('aria-atomic', 'true');
      ariaLive.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;';
      document.body.appendChild(ariaLive);
    }
    ariaLive.textContent = '';
    requestAnimationFrame(() => { ariaLive.textContent = msg; });
  }


  /* ================================================================
     INIT
     ================================================================ */
  function init() {
    initFilter();
    initLightbox();
  }

  /* Pokreni kada je DOM spreman */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* Javni API (opciono za debug) */
  return { openLightbox, closeLightbox, applyFilter };

})();