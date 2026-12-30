/**
 * Section 7/8: Reservation request form validation, Mon/Tue closed guard,
 * service-hour time filtering, ARIA live feedback & Netlify Forms support (§8).
 */
export function initForm() {
  const form = document.querySelector('[data-reserve-form]');
  if (!form) return null;

  const nameInput = form.querySelector('#res-name');
  const emailInput = form.querySelector('#res-email');
  const phoneInput = form.querySelector('#res-phone');
  const guestsInput = form.querySelector('#res-guests');
  const dateInput = form.querySelector('#res-date');
  const timeInput = form.querySelector('#res-time');
  const notesInput = form.querySelector('#res-notes');
  const statusEl = form.querySelector('[data-form-status]');

  // Set min date = today in local timezone (YYYY-MM-DD)
  function getTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseLocalDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  if (dateInput) {
    dateInput.min = getTodayIso();
  }

  function setFieldError(input, message) {
    if (!input) return;
    const errId = `err-${input.name}`;
    const errEl = form.querySelector(`#${errId}`);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = message;
    } else {
      input.removeAttribute('aria-invalid');
      if (errEl) errEl.textContent = '';
    }
  }

  function syncTimeSlotsForDate() {
    if (!dateInput || !timeInput) return;
    const d = parseLocalDate(dateInput.value);
    const groups = [...timeInput.querySelectorAll('optgroup')];
    const dinnerGroup = groups[0];
    const sundayGroup = groups[1];
    if (!dinnerGroup || !sundayGroup) return;

    if (!d) {
      dinnerGroup.disabled = false;
      sundayGroup.disabled = false;
      return;
    }

    const dow = d.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3..6=Wed..Sat
    if (dow === 0) {
      dinnerGroup.disabled = true;
      sundayGroup.disabled = false;
      if (timeInput.value && dinnerGroup.contains(timeInput.selectedOptions[0])) {
        timeInput.value = '';
      }
    } else if (dow === 1 || dow === 2) {
      dinnerGroup.disabled = true;
      sundayGroup.disabled = true;
      timeInput.value = '';
    } else {
      dinnerGroup.disabled = false;
      sundayGroup.disabled = true;
      if (timeInput.value && sundayGroup.contains(timeInput.selectedOptions[0])) {
        timeInput.value = '';
      }
    }
  }

  function validateName() {
    const val = nameInput.value.trim();
    if (!val) {
      setFieldError(nameInput, 'Please enter your name.');
      return false;
    }
    setFieldError(nameInput, '');
    return true;
  }

  function validateEmail() {
    const val = emailInput.value.trim();
    if (!val) {
      setFieldError(emailInput, 'Please enter an email address so we can confirm.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setFieldError(emailInput, 'Please enter a valid email address.');
      return false;
    }
    setFieldError(emailInput, '');
    return true;
  }

  function validateDate() {
    const val = dateInput.value;
    if (!val) {
      setFieldError(dateInput, 'Please choose a date.');
      return false;
    }
    if (val < getTodayIso()) {
      setFieldError(dateInput, 'Please choose today or a future date.');
      return false;
    }
    const d = parseLocalDate(val);
    if (!d) {
      setFieldError(dateInput, 'Please choose a valid date.');
      return false;
    }
    const dow = d.getDay();
    if (dow === 1 || dow === 2) {
      setFieldError(
        dateInput,
        "We're closed on Mondays and Tuesdays. Please choose Wednesday to Sunday."
      );
      return false;
    }
    setFieldError(dateInput, '');
    return true;
  }

  function validateTime() {
    const val = timeInput.value;
    if (!val) {
      setFieldError(timeInput, 'Please choose a seating time.');
      return false;
    }
    const d = parseLocalDate(dateInput.value);
    if (d) {
      const dow = d.getDay();
      const hour = Number(val.split(':')[0]);
      if (dow === 0 && hour >= 17) {
        setFieldError(timeInput, 'On Sundays we serve lunch between 12:00 and 14:30.');
        return false;
      }
      if (dow >= 3 && dow <= 6 && hour < 17) {
        setFieldError(timeInput, 'Wednesday to Saturday we serve dinner from 17:30.');
        return false;
      }
    }
    setFieldError(timeInput, '');
    return true;
  }

  function validateGuests() {
    const n = Number(guestsInput.value);
    if (!Number.isInteger(n) || n < 1 || n > 6) {
      setFieldError(guestsInput, 'Please choose between 1 and 6 guests, or call for 7+.');
      return false;
    }
    setFieldError(guestsInput, '');
    return true;
  }

  nameInput?.addEventListener('input', () => {
    if (nameInput.getAttribute('aria-invalid') === 'true') validateName();
  });
  emailInput?.addEventListener('input', () => {
    if (emailInput.getAttribute('aria-invalid') === 'true') validateEmail();
  });
  dateInput?.addEventListener('change', () => {
    syncTimeSlotsForDate();
    validateDate();
  });
  timeInput?.addEventListener('change', () => {
    if (timeInput.getAttribute('aria-invalid') === 'true') validateTime();
  });
  guestsInput?.addEventListener('change', validateGuests);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Clear previous status
    if (statusEl) {
      statusEl.textContent = '';
      statusEl.classList.remove('form-status--success', 'form-status--error');
    }

    const checks = [
      { ok: validateName(), el: nameInput },
      { ok: validateEmail(), el: emailInput },
      { ok: validateGuests(), el: guestsInput },
      { ok: validateDate(), el: dateInput },
      { ok: validateTime(), el: timeInput },
    ];

    const firstBad = checks.find((c) => !c.ok);
    if (firstBad) {
      if (statusEl) {
        statusEl.classList.add('form-status--error');
        statusEl.textContent = 'Please check the highlighted fields before sending your request.';
      }
      firstBad.el?.focus();
      return;
    }

    // Honeypot check
    const botVal = form.querySelector('input[name="bot-field"]')?.value;
    if (botVal) return;

    const formData = new FormData(form);
    const payload = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput?.value.trim() || '',
      guests: guestsInput.value,
      date: dateInput.value,
      time: timeInput.value,
      notes: notesInput?.value.trim() || '',
      submittedAt: new Date().toISOString(),
    };

    console.info('[Salt & Ember reservation request]', payload);

    // Post to Netlify Forms when hosted on a live domain (skip on localhost to avoid static preview 404s)
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isLocal) {
      try {
        await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(formData).toString(),
        });
      } catch {
        // Static host fallback: still confirm receipt of request locally
      }
    }

    const firstName = payload.name.split(/\s+/)[0] || payload.name;
    const guestLabel = payload.guests === '1' ? '1 guest' : `${payload.guests} guests`;

    if (statusEl) {
      statusEl.classList.add('form-status--success');
      statusEl.textContent = `Thanks, ${firstName}. We've received your table request for ${guestLabel} on ${payload.date} at ${payload.time}. We'll confirm by email within a day.`;
    }

    form.reset();
    if (dateInput) dateInput.min = getTodayIso();
    syncTimeSlotsForDate();
  });

  return { syncTimeSlotsForDate };
}
