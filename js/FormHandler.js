/**
 * ============================================================
 * STUDIO GOBO — Contact Form Handler
 * js/FormHandler.js
 *
 * Funkcionalnosti:
 *  1. Auto min-datum na date pickeru (sutra)
 *  2. Sync custom radio gumba ↔ paket dropdown
 *  3. Submit intercept → loading state → success view
 *  4. StudioGobo.toast() notifikacija
 *  5. Klijentska validacija sa inline greškama
 *  6. Reset forme iz success view-a
 * ============================================================
 */

'use strict';

const FormHandler = (function () {

  /* ── Selektori ────────────────────────────────────────────── */
  const SEL = {
    form:        '#contact-form',
    submitBtn:   '#form-submit',
    successEl:   '#form-success',
    resetBtn:    '#form-reset-btn',

    dateInput:   '#datum',
    paketeInput: '#paket',

    radioInputs:  '.inquiry-option',   // custom radio dugmad
    radioLabels:  '.inquiry-label',

    nameInput:    '#ime',
    emailInput:   '#email',
    porukInput:   '#poruka',
    saglasnost:   '#saglasnost',
  };

  /* ── Paket grupe po tipu upita ────────────────────────────── */
  const PAKET_GROUPS = {
    'zakup-studija':        ['satno-2h', 'satno-3h', 'pola-dana', 'ceo-dan', 'custom'],
    'usluga-fotografisanja': ['portret', 'editorial', 'porodica'],
  };

  /* ── Labele grešaka ───────────────────────────────────────── */
  const ERROR_MESSAGES = {
    ime:       'Unesite vaše ime i prezime.',
    email:     'Unesite ispravnu email adresu.',
    datum:     'Izaberite datum koji je u budućnosti.',
    poruka:    'Opišite projekat u nekoliko rečenica.',
    saglasnost:'Morate prihvatiti uslove korišćenja.',
  };

  /* ── DOM reference ────────────────────────────────────────── */
  let formEl, submitBtn, successEl, resetBtn,
      dateInput, paketSelect;


  /* ================================================================
     1. MIN DATUM — sutra
     ================================================================ */
  function initMinDate() {
    dateInput = document.querySelector(SEL.dateInput);
    if (!dateInput) return;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const yyyy = tomorrow.getFullYear();
    const mm   = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const dd   = String(tomorrow.getDate()).padStart(2, '0');

    dateInput.min = `${yyyy}-${mm}-${dd}`;

    /* Spreči ručni unos prošlog datuma */
    dateInput.addEventListener('change', () => {
      if (dateInput.value && dateInput.value < dateInput.min) {
        dateInput.value = '';
        showFieldError(dateInput, ERROR_MESSAGES.datum);
      } else {
        clearFieldError(dateInput);
      }
    });
  }


  /* ================================================================
     2. SYNC radio → paket dropdown
     ================================================================ */
  function initRadioSync() {
    paketSelect = document.querySelector(SEL.paketeInput);
    if (!paketSelect) return;

    const radios = document.querySelectorAll(SEL.radioInputs);
    if (!radios.length) return;

    radios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;

        const tipUpita    = radio.value; // npr. 'zakup-studija'
        const validValues = PAKET_GROUPS[tipUpita] || [];

        /* Ako trenutno izabrana opcija ne pripada novom tipu — reset */
        const currentVal = paketSelect.value;
        if (currentVal && !validValues.includes(currentVal)) {
          paketSelect.value = '';
        }

        /* Vizuelno naglasi relevantne optgroup-ove */
        highlightRelevantOptions(tipUpita);
      });
    });
  }

  function highlightRelevantOptions(tipUpita) {
    if (!paketSelect) return;

    const groups = paketSelect.querySelectorAll('optgroup');
    groups.forEach(group => {
      /* Mapa label → tip */
      const labelLower = group.label.toLowerCase();
      const isZakup    = labelLower.includes('zakup');
      const isUsluga   = labelLower.includes('usluge') || labelLower.includes('fotografisanja');

      const active =
        (tipUpita === 'zakup-studija'         && isZakup) ||
        (tipUpita === 'usluga-fotografisanja'  && isUsluga);

      /* Vizuelno istakni — boja je ograničena u nativnom selectu,
         ali stil optgroup label-a radi u većini browsera */
      group.style.fontWeight = active ? '600' : '400';
      group.style.color      = active ? 'inherit' : '#8C8782';

      /* Disabled opcije van aktivne grupe */
      Array.from(group.options).forEach(opt => {
        opt.disabled = !active;
      });
    });

    /* Ako je vrednost sada disabled — resetuj */
    const selectedOpt = paketSelect.options[paketSelect.selectedIndex];
    if (selectedOpt && selectedOpt.disabled) {
      paketSelect.value = '';
    }
  }


  /* ================================================================
     3. VALIDACIJA
     ================================================================ */
  function validateForm() {
    let valid = true;
    clearAllErrors();

    /* Ime */
    const nameEl = formEl.querySelector(SEL.nameInput);
    if (nameEl && nameEl.value.trim().length < 2) {
      showFieldError(nameEl, ERROR_MESSAGES.ime);
      valid = false;
    }

    /* Email */
    const emailEl = formEl.querySelector(SEL.emailInput);
    if (emailEl) {
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(emailEl.value.trim())) {
        showFieldError(emailEl, ERROR_MESSAGES.email);
        valid = false;
      }
    }

    /* Datum */
    if (dateInput && dateInput.required) {
      if (!dateInput.value || dateInput.value < dateInput.min) {
        showFieldError(dateInput, ERROR_MESSAGES.datum);
        valid = false;
      }
    }

    /* Poruka */
    const porukaEl = formEl.querySelector(SEL.porukInput);
    if (porukaEl && porukaEl.value.trim().length < 10) {
      showFieldError(porukaEl, ERROR_MESSAGES.poruka);
      valid = false;
    }

    /* Saglasnost */
    const checkEl = formEl.querySelector(SEL.saglasnost);
    if (checkEl && !checkEl.checked) {
      showCheckboxError(checkEl, ERROR_MESSAGES.saglasnost);
      valid = false;
    }

    /* Fokusiraj prvo polje sa greškom */
    if (!valid) {
      const firstError = formEl.querySelector('.field-error');
      if (firstError) {
        const input = firstError.previousElementSibling;
        if (input) input.focus({ preventScroll: false });
      }
    }

    return valid;
  }

  /* ── Inline greška ispod polja ──────────────────────────── */
  function showFieldError(input, message) {
    clearFieldError(input);

    input.setAttribute('aria-invalid', 'true');
    input.style.borderColor = 'rgba(192, 57, 43, 0.6)';
    input.style.boxShadow   = '0 0 0 3px rgba(192, 57, 43, 0.1)';

    const errEl = document.createElement('p');
    errEl.className = 'field-error';
    errEl.style.cssText = `
      font-size: 0.75rem;
      color: #c0392b;
      margin-top: 4px;
      display: flex;
      align-items: center;
      gap: 4px;
    `;
    errEl.setAttribute('role', 'alert');
    errEl.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <circle cx="8" cy="8" r="7"/>
        <line x1="8" y1="5" x2="8" y2="8.5" stroke-linecap="round"/>
        <circle cx="8" cy="11" r="0.5" fill="currentColor" stroke="none"/>
      </svg>
      ${message}`;

    input.insertAdjacentElement('afterend', errEl);
  }

  function showCheckboxError(input, message) {
    const wrapper = input.closest('.form-check') || input.parentElement;
    if (!wrapper) return;

    clearFieldError(input);

    const errEl = document.createElement('p');
    errEl.className = 'field-error';
    errEl.style.cssText = 'font-size:0.75rem; color:#c0392b; margin-top:4px;';
    errEl.setAttribute('role', 'alert');
    errEl.textContent = message;

    wrapper.insertAdjacentElement('afterend', errEl);
  }

  function clearFieldError(input) {
    input.removeAttribute('aria-invalid');
    input.style.borderColor = '';
    input.style.boxShadow   = '';

    const next = input.nextElementSibling;
    if (next && next.classList.contains('field-error')) {
      next.remove();
    }
  }

  function clearAllErrors() {
    formEl.querySelectorAll('.field-error').forEach(el => el.remove());
    formEl.querySelectorAll('[aria-invalid]').forEach(el => {
      el.removeAttribute('aria-invalid');
      el.style.borderColor = '';
      el.style.boxShadow   = '';
    });
  }

  /* Real-time čišćenje greške pri unosu */
  function initLiveValidation() {
    const fields = formEl.querySelectorAll('.form-input, .form-textarea, .form-select');
    fields.forEach(field => {
      field.addEventListener('input', () => clearFieldError(field));
      field.addEventListener('change', () => clearFieldError(field));
    });
  }


  /* ================================================================
     4. SUBMIT — loading → success
     ================================================================ */
  function initSubmit() {
    if (!formEl || !submitBtn) return;

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!validateForm()) return;

      /* ── Loading state ────────────────────────────────── */
      setLoadingState(true);

      try {
        /*
         * PRODUKCIJA: Zameni simulaciju sa pravim fetch pozivom.
         *
         * const data = new FormData(formEl);
         * const res  = await fetch('https://formspree.io/f/YOUR_ID', {
         *   method: 'POST',
         *   body: data,
         *   headers: { 'Accept': 'application/json' }
         * });
         * if (!res.ok) throw new Error('Server error');
         */

        /* Simulacija mrežnog zahteva */
        await delay(1400);

        /* ── Success ────────────────────────────────────── */
        showSuccess();

        /* Toast obaveštenje */
        if (window.StudioGobo && typeof window.StudioGobo.toast === 'function') {
          window.StudioGobo.toast('Upit je uspešno poslat! Odgovorićemo uskoro.', 'success');
        }

      } catch (err) {
        console.error('FormHandler: greška pri slanju.', err);

        setLoadingState(false);

        if (window.StudioGobo && typeof window.StudioGobo.toast === 'function') {
          window.StudioGobo.toast('Greška pri slanju. Pokušajte ponovo ili nas pozovite direktno.', 'error');
        } else {
          alert('Greška pri slanju. Kontaktirajte nas na info@studiogobo.rs');
        }
      }
    });
  }

  /* ── Loading state na dugmetu ───────────────────────────── */
  function setLoadingState(isLoading) {
    if (!submitBtn) return;

    submitBtn.disabled = isLoading;

    if (isLoading) {
      submitBtn.dataset.originalHtml = submitBtn.innerHTML;
      submitBtn.innerHTML = `
        <svg
          width="16" height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          style="animation: spin-btn 0.8s linear infinite;"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="6" stroke-dasharray="20" stroke-dashoffset="5" opacity="0.4"/>
          <path d="M8 2a6 6 0 0 1 6 6" stroke-linecap="round"/>
        </svg>
        Slanje&hellip;
      `;
      submitBtn.style.opacity = '0.82';

      /* Inject spin keyframe jednom */
      if (!document.getElementById('spin-btn-style')) {
        const style = document.createElement('style');
        style.id = 'spin-btn-style';
        style.textContent = '@keyframes spin-btn { to { transform: rotate(360deg); } }';
        document.head.appendChild(style);
      }
    } else {
      submitBtn.innerHTML = submitBtn.dataset.originalHtml || 'Pošalji Upit';
      submitBtn.style.opacity = '';
    }
  }

  /* ── Success view ───────────────────────────────────────── */
  function showSuccess() {
    setLoadingState(false);

    /* Sakrij formu */
    formEl.style.display = 'none';

    /* Prikaži success panel */
    if (successEl) {
      successEl.removeAttribute('hidden');
      successEl.style.display = 'flex';
      successEl.setAttribute('aria-hidden', 'false');
      successEl.setAttribute('tabindex', '-1');

      /* Glatka animacija */
      successEl.style.opacity   = '0';
      successEl.style.transform = 'translateY(12px)';
      successEl.style.transition = 'opacity 0.4s ease, transform 0.4s ease';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          successEl.style.opacity   = '1';
          successEl.style.transform = 'translateY(0)';
        });
      });

      successEl.focus();
    }
  }

  /* ── Reset forme ────────────────────────────────────────── */
  function initReset() {
    resetBtn = document.querySelector(SEL.resetBtn);
    if (!resetBtn || !formEl) return;

    resetBtn.addEventListener('click', () => {
      /* Sakrij success */
      if (successEl) {
        successEl.style.display = '';
        successEl.setAttribute('aria-hidden', 'true');
        successEl.removeAttribute('tabindex');
      }

      /* Reset i prikaži formu */
      formEl.reset();
      formEl.style.display = '';
      clearAllErrors();
      setLoadingState(false);

      /* Re-enable sve opcije koje su disabled zbog radio sync-a */
      if (paketSelect) {
        Array.from(paketSelect.options).forEach(opt => {
          opt.disabled = false;
        });
        Array.from(paketSelect.querySelectorAll('optgroup')).forEach(g => {
          g.style.fontWeight = '';
          g.style.color      = '';
        });
      }

      /* Fokus na prvo polje */
      const firstField = formEl.querySelector('.form-input, .form-select, .form-textarea');
      if (firstField) firstField.focus({ preventScroll: false });
    });
  }


  /* ================================================================
     HELPERS
     ================================================================ */
  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }


  /* ================================================================
     INIT
     ================================================================ */
  function init() {
    formEl    = document.querySelector(SEL.form);
    submitBtn = document.querySelector(SEL.submitBtn);
    successEl = document.querySelector(SEL.successEl);

    /* Izlaz ako forma ne postoji na ovoj stranici */
    if (!formEl) return;

    initMinDate();
    initRadioSync();
    initLiveValidation();
    initSubmit();
    initReset();
  }

  /* Pokreni kada je DOM spreman */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* Javni API */
  return { init };

})();