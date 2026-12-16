(() => {
  "use strict";

  // =========================================================================
  // Clean Integration Hooks (Upgradeable to Webhook / CRM / SMS Automation)
  // =========================================================================
  const STORAGE_KEY = "all_about_pets_booking_requests";

  const BookingHooks = {
    // Drop in a webhook, Google Apps Script, or API URL later to enable live POST
    webhookUrl: "",
    // Optional async callback: async (payload) => { ... }
    onSubmit: null,
    getSavedRequests() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (_err) {
        return [];
      }
    }
  };

  window.AllAboutPetsBooking = BookingHooks;

  // Keep footer copyright year current
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // =========================================================================
  // 1. Accessible FAQ Accordion
  // =========================================================================
  const faqTriggers = document.querySelectorAll(".faq-trigger");

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      faqTriggers.forEach((other) => {
        if (other !== trigger && other.getAttribute("aria-expanded") === "true") {
          other.setAttribute("aria-expanded", "false");
          const otherPanelId = other.getAttribute("aria-controls");
          const otherPanel = otherPanelId ? document.getElementById(otherPanelId) : null;
          if (otherPanel) {
            otherPanel.hidden = true;
          }
        }
      });

      trigger.setAttribute("aria-expanded", String(!isExpanded));
      if (panel) {
        panel.hidden = isExpanded;
      }
    });
  });

  // =========================================================================
  // 2. Service Card Quick-Select -> Pre-fill Service Dropdown
  // =========================================================================
  const serviceSelect = document.getElementById("service-type");
  const serviceButtons = document.querySelectorAll(".service-select-btn");

  serviceButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = btn.getAttribute("data-service");
      if (serviceSelect && chosen) {
        serviceSelect.value = chosen;
        serviceSelect.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  });

  // =========================================================================
  // 3. Date Helpers & Interactive Mon–Sat Calendar Picker
  // =========================================================================
  const bookingForm = document.getElementById("booking-form");
  const bookingSubmitBtn = document.getElementById("booking-submit-btn");
  const errorSummary = document.getElementById("form-error-summary");
  const confirmationBox = document.getElementById("booking-confirmation");
  const confirmationText = document.getElementById("booking-confirmation-text");
  const networkErrorBox = document.getElementById("booking-network-error");

  const ownerNameInput = document.getElementById("owner-name");
  const ownerPhoneInput = document.getElementById("owner-phone");
  const petNameInput = document.getElementById("pet-name");
  const preferredDateInput = document.getElementById("preferred-date");
  const smsOptInInput = document.getElementById("sms-opt-in");

  const calPrevBtn = document.getElementById("cal-prev-btn");
  const calNextBtn = document.getElementById("cal-next-btn");
  const calMonthLabel = document.getElementById("cal-month-label");
  const calendarDaysEl = document.getElementById("calendar-days");

  function toISODate(year, monthIndex, day) {
    const m = String(monthIndex + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  }

  function parseISODate(iso) {
    const parts = iso.split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getTodayLocal() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function getTodayLocalISO() {
    const today = getTodayLocal();
    return toISODate(today.getFullYear(), today.getMonth(), today.getDate());
  }

  function isSundayISO(iso) {
    const dt = parseISODate(iso);
    return dt ? dt.getDay() === 0 : false;
  }

  function formatDisplayDate(iso) {
    const dt = parseISODate(iso);
    if (!dt) return iso;
    return dt.toLocaleDateString("en-US", {
      weekday: "short",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  const today = getTodayLocal();
  const todayISO = getTodayLocalISO();
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();

  if (preferredDateInput) {
    preferredDateInput.min = todayISO;
  }

  function renderCalendar() {
    if (!calendarDaysEl || !calMonthLabel) return;

    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startWeekday = firstOfMonth.getDay();
    const selectedISO = preferredDateInput ? preferredDateInput.value.trim() : "";

    calMonthLabel.textContent = firstOfMonth.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });

    if (calPrevBtn) {
      const isCurrentMonth =
        viewYear === today.getFullYear() && viewMonth === today.getMonth();
      calPrevBtn.disabled = isCurrentMonth;
    }

    calendarDaysEl.innerHTML = "";

    for (let i = 0; i < startWeekday; i += 1) {
      const spacer = document.createElement("span");
      spacer.className = "cal-day-empty";
      spacer.setAttribute("aria-hidden", "true");
      calendarDaysEl.appendChild(spacer);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toISODate(viewYear, viewMonth, day);
      const cellDate = new Date(viewYear, viewMonth, day);
      const isPast = iso < todayISO;
      const isSunday = cellDate.getDay() === 0;
      const isToday = iso === todayISO;
      const isSelected = iso === selectedISO;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(day);
      btn.setAttribute("data-date", iso);

      if (isToday) btn.classList.add("cal-day-today");
      if (isSunday) btn.classList.add("cal-day-sunday");
      if (isSelected) {
        btn.classList.add("cal-day-selected");
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.setAttribute("aria-pressed", "false");
      }

      if (isPast || isSunday) {
        btn.disabled = true;
        btn.setAttribute(
          "aria-label",
          `${formatDisplayDate(iso)}${isSunday ? " (Closed Sunday)" : " (Unavailable)"}`
        );
      } else {
        btn.setAttribute("aria-label", `Select ${formatDisplayDate(iso)}`);
        btn.addEventListener("click", () => {
          if (preferredDateInput) {
            preferredDateInput.value = iso;
            preferredDateInput.dispatchEvent(new Event("change", { bubbles: true }));
          }
          renderCalendar();
        });
      }

      calendarDaysEl.appendChild(btn);
    }
  }

  if (calPrevBtn) {
    calPrevBtn.addEventListener("click", () => {
      if (viewMonth === 0) {
        viewMonth = 11;
        viewYear -= 1;
      } else {
        viewMonth -= 1;
      }
      renderCalendar();
    });
  }

  if (calNextBtn) {
    calNextBtn.addEventListener("click", () => {
      if (viewMonth === 11) {
        viewMonth = 0;
        viewYear += 1;
      } else {
        viewMonth += 1;
      }
      renderCalendar();
    });
  }

  if (preferredDateInput) {
    preferredDateInput.addEventListener("change", () => {
      const parsed = parseISODate(preferredDateInput.value.trim());
      if (parsed) {
        viewYear = parsed.getFullYear();
        viewMonth = parsed.getMonth();
      }
      renderCalendar();
    });
  }

  renderCalendar();

  // =========================================================================
  // 4. Booking Request Validation & Submission
  // =========================================================================
  function setFieldError(inputEl, message) {
    if (!inputEl) return true;
    const errorEl = document.getElementById(`${inputEl.id}-error`);
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      if (errorEl) errorEl.textContent = message;
      return false;
    }
    inputEl.removeAttribute("aria-invalid");
    if (errorEl) errorEl.textContent = "";
    return true;
  }

  function validateOwnerName() {
    const val = ownerNameInput.value.trim();
    if (!val) return setFieldError(ownerNameInput, "Please enter your name.");
    if (val.length < 2) {
      return setFieldError(ownerNameInput, "Please enter at least 2 characters.");
    }
    return setFieldError(ownerNameInput, "");
  }

  function validateOwnerPhone() {
    const val = ownerPhoneInput.value.trim();
    const digits = val.replace(/\D/g, "");
    if (!val) {
      return setFieldError(ownerPhoneInput, "Please enter your phone number so we can confirm.");
    }
    if (digits.length < 10) {
      return setFieldError(ownerPhoneInput, "Please enter a valid 10-digit phone number.");
    }
    return setFieldError(ownerPhoneInput, "");
  }

  function validatePetName() {
    const val = petNameInput.value.trim();
    if (!val) return setFieldError(petNameInput, "Please enter your pet's name.");
    return setFieldError(petNameInput, "");
  }

  function validateServiceType() {
    const val = serviceSelect.value.trim();
    if (!val) return setFieldError(serviceSelect, "Please select a service type.");
    return setFieldError(serviceSelect, "");
  }

  function validatePreferredDate() {
    const val = preferredDateInput.value.trim();
    if (!val) return setFieldError(preferredDateInput, "Please choose a preferred date.");
    if (val < getTodayLocalISO()) {
      return setFieldError(preferredDateInput, "Please select today or a future date.");
    }
    if (isSundayISO(val)) {
      return setFieldError(
        preferredDateInput,
        "We are closed on Sundays. Please choose a Monday–Saturday date."
      );
    }
    return setFieldError(preferredDateInput, "");
  }

  const fieldValidators = [
    { input: ownerNameInput, validate: validateOwnerName, event: "input" },
    { input: ownerPhoneInput, validate: validateOwnerPhone, event: "input" },
    { input: petNameInput, validate: validatePetName, event: "input" },
    { input: serviceSelect, validate: validateServiceType, event: "change" },
    { input: preferredDateInput, validate: validatePreferredDate, event: "change" }
  ];

  fieldValidators.forEach(({ input, validate, event }) => {
    if (!input) return;
    input.addEventListener(event, () => {
      if (confirmationBox && !confirmationBox.hidden) confirmationBox.hidden = true;
      if (networkErrorBox && !networkErrorBox.hidden) networkErrorBox.hidden = true;
      if (input.getAttribute("aria-invalid") === "true") {
        validate();
        const anyInvalid = fieldValidators.some(
          (item) => item.input && item.input.getAttribute("aria-invalid") === "true"
        );
        if (!anyInvalid && errorSummary) errorSummary.hidden = true;
      }
    });
  });

  async function dispatchBookingRequest(payload) {
    // 1. Save locally for lean lead capture and easy testing
    try {
      const existing = BookingHooks.getSavedRequests();
      existing.push(payload);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    } catch (_err) {
      // Ignore storage quota / private mode issues
    }

    // 2. Optional webhook POST when upgraded later
    if (BookingHooks.webhookUrl) {
      await fetch(BookingHooks.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    }

    // 3. Optional JS callback hook for future integrations
    if (typeof BookingHooks.onSubmit === "function") {
      await BookingHooks.onSubmit(payload);
    }

    // 4. Broadcast DOM event for analytics or CRM plugins
    window.dispatchEvent(
      new CustomEvent("allAboutPets:bookingSubmitted", { detail: payload })
    );
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (confirmationBox) confirmationBox.hidden = true;
      if (networkErrorBox) networkErrorBox.hidden = true;

      let firstInvalid = null;
      let allValid = true;

      fieldValidators.forEach(({ input, validate }) => {
        const isValid = validate();
        if (!isValid) {
          allValid = false;
          if (!firstInvalid) firstInvalid = input;
        }
      });

      if (!allValid) {
        if (errorSummary) errorSummary.hidden = false;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (errorSummary) errorSummary.hidden = true;

      const payload = {
        ownerName: ownerNameInput.value.trim(),
        phone: ownerPhoneInput.value.trim(),
        petName: petNameInput.value.trim(),
        serviceType: serviceSelect.value.trim(),
        preferredDate: preferredDateInput.value.trim(),
        smsOptIn: Boolean(smsOptInInput && smsOptInInput.checked),
        submittedAt: new Date().toISOString(),
        source: "all-about-pets-web"
      };

      const defaultBtnText = bookingSubmitBtn
        ? bookingSubmitBtn.textContent.trim()
        : "Request an Appointment";

      if (bookingSubmitBtn) {
        bookingSubmitBtn.disabled = true;
        bookingSubmitBtn.textContent = "Submitting...";
      }

      try {
        await dispatchBookingRequest(payload);

        const dateLabel = formatDisplayDate(payload.preferredDate);
        const contactMethod = payload.smsOptIn
          ? "text or call you"
          : "call you";

        if (confirmationText) {
          confirmationText.textContent = "";
          const strong = document.createElement("strong");
          strong.textContent = "Appointment request received! ";
          const span = document.createElement("span");
          span.textContent = `We have ${payload.petName}'s ${payload.serviceType} request for ${dateLabel}. Our team will ${contactMethod} at ${payload.phone} to confirm.`;
          confirmationText.appendChild(strong);
          confirmationText.appendChild(span);
        }

        bookingForm.reset();
        if (smsOptInInput) smsOptInInput.checked = true;
        fieldValidators.forEach(({ input }) => {
          if (input) setFieldError(input, "");
        });
        renderCalendar();

        if (confirmationBox) {
          confirmationBox.hidden = false;
          confirmationBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      } catch (_err) {
        if (networkErrorBox) {
          networkErrorBox.hidden = false;
        }
      } finally {
        if (bookingSubmitBtn) {
          bookingSubmitBtn.disabled = false;
          bookingSubmitBtn.textContent = defaultBtnText;
        }
      }
    });
  }
})();
