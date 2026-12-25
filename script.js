"use strict";

/* ===== 1. ÜZENETEK (csak az űrlap használja) ===== */
const messages = {
  hu: {
    required: "Töltsd ki ezt a mezőt.",
    email: "Adj meg egy érvényes e-mail-címet.",
    sending: "Küldés folyamatban…",
    success: "Köszönjük, az üzenetedet elküldtük.",
    failure: "Az üzenetet nem sikerült elküldeni. Próbáld újra később.",
    notReady: "Az üzenetküldés még nincs bekapcsolva, az üzenet nem lett elküldve."
  },
  en: {
    required: "Please fill in this field.",
    email: "Please enter a valid email address.",
    sending: "Sending…",
    success: "Thank you, your message has been sent.",
    failure: "Your message could not be sent. Please try again later.",
    notReady: "Messaging is not switched on yet, so your message was not sent."
  }
};

let currentLang = "hu";

/* ===== 2. NYELVVÁLTÁS ===== */
const textElements = document.querySelectorAll("[data-en]");
const labelElements = document.querySelectorAll("[data-en-aria-label]");
const langButtons = document.querySelectorAll("button[data-lang]");
const metaDescription = document.querySelector('meta[name="description"]');

const descriptions = {
  hu: metaDescription.content,
  en: "Audio equipment inspection and repair, electronics repair and custom circuit design. NEXTRON – Technology. Precision. Innovation."
};

// A HTML-ben lévő magyar szövegeket eltesszük a visszaváltáshoz.
const huTexts = new Map();
const huLabels = new Map();
textElements.forEach((el) => huTexts.set(el, el.textContent));
labelElements.forEach((el) => huLabels.set(el, el.getAttribute("aria-label")));

function setLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  metaDescription.content = descriptions[lang];

  textElements.forEach((el) => {
    el.textContent = lang === "en" ? el.dataset.en : huTexts.get(el);
  });
  labelElements.forEach((el) => {
    const label = lang === "en" ? el.getAttribute("data-en-aria-label") : huLabels.get(el);
    el.setAttribute("aria-label", label);
  });
  langButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
  });

  clearFormMessages();

  // Privát módban a tárolás tiltva lehet; az oldal akkor is működik.
  try { localStorage.setItem("nextron-lang", lang); } catch (error) {}
}

langButtons.forEach((button) => {
  button.addEventListener("click", () => setLanguage(button.dataset.lang));
});

/* ===== 3. LENYÍLÓ MENÜ ===== */
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
const menuPanel = document.getElementById("menu-panel");

function setMenu(open) {
  menuPanel.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
}

menuButton.addEventListener("click", () => setMenu(menuPanel.hidden));

menuPanel.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

// Külső kattintásra záródik
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});

// ESC billentyűre záródik, és a fókusz visszakerül a gombra
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menuPanel.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ===== 4. KAPCSOLATI ŰRLAP ===== */
const form = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");
const submitButton = document.getElementById("submit-button");
const fields = form.querySelectorAll(".field input, .field textarea");

form.noValidate = true; // saját, kétnyelvű hibaüzeneteket használunk

function showError(field, message) {
  document.getElementById(field.id + "-error").textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function showStatus(key, isError = false) {
  formStatus.textContent = key ? messages[currentLang][key] : "";
  formStatus.classList.toggle("is-error", isError);
}

function clearFormMessages() {
  fields.forEach((field) => showError(field, ""));
  showStatus("");
}

function validateForm() {
  let firstInvalid = null;
  fields.forEach((field) => {
    let message = "";
    if (!field.value.trim()) message = messages[currentLang].required;
    else if (!field.validity.valid) message = messages[currentLang].email;
    showError(field, message);
    if (message && !firstInvalid) firstInvalid = field;
  });
  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}

fields.forEach((field) => {
  field.addEventListener("input", () => showError(field, ""));
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showStatus("");
  if (!validateForm()) return;

  // Amíg nincs valódi azonosító, nem teszünk úgy, mintha elküldtük volna.
  if (form.action.includes("FORM_ID")) {
    showStatus("notReady", true);
    return;
  }

  submitButton.disabled = true;
  showStatus("sending");
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    form.reset();
    showStatus("success");
  } catch (error) {
    showStatus("failure", true);
  } finally {
    submitButton.disabled = false;
  }
});

/* ===== 5. INDULÁS ===== */
document.getElementById("year").textContent = new Date().getFullYear();

let savedLang = null;
try { savedLang = localStorage.getItem("nextron-lang"); } catch (error) {}
if (savedLang === "en") setLanguage("en");
