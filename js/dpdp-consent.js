// Synergy Brand Architect - DPDP Act (India) Privacy & Consent Banner
// Notice Version: 2027-01-v1 | Supports English & Hindi (Eighth Schedule language)
(function () {
  var STORAGE_KEY = "synergy_dpdp_consent_v1";
  var NOTICE_VERSION = "2027-01-v1";

  // Never show inside /admin
  if (window.location.pathname.indexOf("/admin") === 0) return;
  if (window.__synergyDpdpBannerInit) return;
  window.__synergyDpdpBannerInit = true;

  var COPY = {
    en: {
      badge: "DPDP Act (India) Notice",
      subtitle: "Synergy Brand Architect Privacy Notice",
      body:
        "Synergy Brand Architect collects personal data only when you submit enquiries, job applications, comments, newsletter signups, or AI chat details. In accordance with the Digital Personal Data Protection (DPDP) Act, 2023, you control your preferences. Essential security storage (Cloudflare Turnstile & session protection) remains active; optional preferences are disabled unless you consent. You may withdraw or modify consent anytime.",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      grievance: "Grievance Officer Contact",
      erasure: "Data Erasure (DPDP Sec 12)",
      customize: "Customize Preferences",
      reject: "Reject All",
      save: "Save Preferences",
      accept: "Accept All",
      essentialTitle: "Essential & Security",
      essentialDesc: "Required for security verification (Turnstile), form submission, and core site operation.",
      alwaysOn: "Always Active",
      chatTitle: "AI Assistant Preferences",
      chatDesc: "Saves widget state and onboarding preferences in your browser.",
      analyticsTitle: "Analytics",
      analyticsDesc: "Optional performance analytics (only enabled if activated with your consent).",
      marketingTitle: "Marketing Updates",
      marketingDesc: "Optional promotional updates and personalized service communications.",
      reopenLabel: "Privacy Settings",
    },
    hi: {
      badge: "DPDP अधिनियम (भारत) सूचना",
      subtitle: "Synergy Brand Architect गोपनीयता सूचना",
      body:
        "Synergy Brand Architect केवल तभी व्यक्तिगत डेटा एकत्र करता है जब आप पूछताछ फ़ॉर्म, जॉब आवेदन, कमेंट, न्यूज़लेटर या AI चैट में अपनी जानकारी दर्ज करते हैं। डिजिटल व्यक्तिगत डेटा संरक्षण (DPDP) अधिनियम, 2023 के अनुसार आपका अपने डेटा पर पूरा नियंत्रण है। आवश्यक सुरक्षा स्टोरेज (Cloudflare Turnstile एवं सत्र सुरक्षा) सक्रिय रहता है; वैकल्पिक प्राथमिकताएं आपकी सहमति के बिना बंद रहती हैं। आप कभी भी अपनी सहमति वापस ले सकते हैं या बदल सकते हैं।",
      privacy: "गोपनीयता नीति",
      terms: "सेवा की शर्तें",
      grievance: "शिकायत अधिकारी संपर्क",
      erasure: "डेटा विलोपन (DPDP धारा 12)",
      customize: "प्राथमिकताएं चुनें",
      reject: "सभी अस्वीकार करें",
      save: "प्राथमिकताएं सहेजें",
      accept: "सभी स्वीकार करें",
      essentialTitle: "आवश्यक एवं सुरक्षा",
      essentialDesc: "सुरक्षा सत्यापन (Turnstile), फ़ॉर्म सबमिशन और वेबसाइट के मुख्य कार्य के लिए आवश्यक।",
      alwaysOn: "हमेशा सक्रिय",
      chatTitle: "AI सहायक प्राथमिकताएं",
      chatDesc: "आपके ब्राउज़र में चैट विजेट की स्थिति और प्राथमिकताएं सहेजता है।",
      analyticsTitle: "एनालिटिक्स",
      analyticsDesc: "वैकल्पिक प्रदर्शन विश्लेषण (केवल आपकी सहमति से सक्रिय)।",
      marketingTitle: "मार्केटिंग अपडेट",
      marketingDesc: "वैकल्पिक प्रचार अपडेट और सेवा सूचनाएं।",
      reopenLabel: "गोपनीयता सेटिंग्स",
    },
  };

  function getSavedConsent() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function generateConsentId() {
    try {
      var bytes = new Uint8Array(8);
      crypto.getRandomValues(bytes);
      return "cns-" + Array.from(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    } catch (e) {
      return "cns-" + Date.now().toString(16);
    }
  }

  function logConsentToServer(record, action, lang) {
    var endpoint =
      (typeof CONVEX_URL !== "undefined" ? CONVEX_URL : "https://qualified-duck-586.convex.cloud") +
      "/api/run/consentLogs/recordConsent";
    try {
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          args: {
            consentId: record.consentId,
            action: action,
            language: lang || "en",
            assistantPrefs: Boolean(record.assistantPrefs),
            analytics: Boolean(record.analytics),
            marketing: Boolean(record.marketing),
            pagePath: String(window.location.pathname || "/").slice(0, 200),
          },
          format: "json",
        }),
      }).catch(function () {});
    } catch (e) {
      // ignore network failure
    }
  }

  function saveConsent(prefs, action, lang) {
    var prev = getSavedConsent();
    var consentId = prev && prev.consentId ? prev.consentId : generateConsentId();
    var record = {
      consentId: consentId,
      version: NOTICE_VERSION,
      timestamp: Date.now(),
      essential: true,
      assistantPrefs: Boolean(prefs.assistantPrefs),
      analytics: Boolean(prefs.analytics),
      marketing: Boolean(prefs.marketing),
    };
    window.synergyConsent = record;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch (e) {
      // ignore storage errors
    }
    logConsentToServer(record, action || "save_preferences", lang || "en");
    window.dispatchEvent(new CustomEvent("synergy:consentUpdated", { detail: record }));
    return record;
  }

  function injectStyles() {
    if (document.getElementById("synergy-dpdp-styles")) return;
    var style = document.createElement("style");
    style.id = "synergy-dpdp-styles";
    style.textContent = [
      "#synergy-dpdp-banner{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);width:calc(100% - 28px);max-width:860px;background:rgba(15,15,17,0.98);color:#e2e8f0;border:1px solid rgba(255,94,20,0.45);border-radius:18px;padding:20px 24px;box-shadow:0 20px 60px rgba(0,0,0,0.75);z-index:2147483000;font-family:inherit;backdrop-filter:blur(14px);box-sizing:border-box}",
      "#synergy-dpdp-banner *{box-sizing:border-box}",
      ".sba-dpdp-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}",
      ".sba-dpdp-badge-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:10px}",
      ".sba-dpdp-badge{display:inline-flex;align-items:center;gap:6px;background:rgba(255,94,20,0.14);border:1px solid rgba(255,94,20,0.45);color:#ff8a4c;font-size:12px;font-weight:700;padding:4px 12px;border-radius:999px}",
      ".sba-dpdp-sub{color:#94a3b8;font-size:12.5px;font-weight:500}",
      ".sba-dpdp-lang{display:inline-flex;background:#1c1c20;border:1px solid #303036;border-radius:999px;padding:3px;gap:2px}",
      ".sba-dpdp-lang button{background:transparent;color:#94a3b8;border:none;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600;cursor:pointer;transition:all .15s}",
      ".sba-dpdp-lang button.active{background:#ff5e14;color:#fff}",
      ".sba-dpdp-body{font-size:13px;line-height:1.58;color:#cbd5e1;margin:0 0 12px 0}",
      ".sba-dpdp-links{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;font-size:12.5px}",
      ".sba-dpdp-link-group{display:flex;flex-wrap:wrap;align-items:center;gap:14px}",
      ".sba-dpdp-links a{color:#ff8a4c;text-decoration:underline;font-weight:500}",
      ".sba-dpdp-links a:hover{color:#ffb085}",
      ".sba-dpdp-custom-btn{background:transparent;border:none;color:#cbd5e1;font-size:12.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:2px 4px}",
      ".sba-dpdp-custom-btn:hover{color:#fff}",
      ".sba-dpdp-prefs{display:none;background:#18181c;border:1px solid #2b2b33;border-radius:12px;padding:12px 14px;margin-bottom:14px;gap:10px;flex-direction:column}",
      ".sba-dpdp-prefs.open{display:flex}",
      ".sba-dpdp-pref-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;font-size:12.5px}",
      ".sba-dpdp-pref-row strong{color:#fff;display:block;font-size:13px;margin-bottom:2px}",
      ".sba-dpdp-pref-row span{color:#94a3b8;font-size:12px}",
      ".sba-dpdp-always{font-size:11px;font-weight:700;color:#22c55e;white-space:nowrap;padding-top:3px}",
      ".sba-dpdp-toggle{width:18px;height:18px;accent-color:#ff5e14;cursor:pointer;margin-top:3px;flex-shrink:0}",
      ".sba-dpdp-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}",
      ".sba-dpdp-btn{border-radius:10px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;transition:all .15s;border:1px solid transparent}",
      ".sba-dpdp-btn-reject{background:#1d1d22;color:#f1f5f9;border-color:#3a3a44}",
      ".sba-dpdp-btn-reject:hover{background:#292930}",
      ".sba-dpdp-btn-save{background:transparent;color:#ff8a4c;border-color:rgba(255,94,20,0.55)}",
      ".sba-dpdp-btn-save:hover{background:rgba(255,94,20,0.12)}",
      ".sba-dpdp-btn-accept{background:#ff5e14;color:#fff}",
      ".sba-dpdp-btn-accept:hover{background:#e5520f}",
      "#synergy-dpdp-reopen{position:fixed;left:16px;bottom:16px;background:rgba(15,15,17,0.92);color:#e2e8f0;border:1px solid rgba(255,94,20,0.4);border-radius:999px;padding:7px 13px;font-size:11.5px;font-weight:600;cursor:pointer;z-index:999990;box-shadow:0 6px 20px rgba(0,0,0,0.45);display:inline-flex;align-items:center;gap:6px}",
      "#synergy-dpdp-reopen:hover{border-color:#ff5e14;color:#fff}",
      "@media(max-width:600px){#synergy-dpdp-banner{padding:16px;bottom:10px}.sba-dpdp-actions{grid-template-columns:1fr}}",
    ].join("");
    document.head.appendChild(style);
  }

  function removeBanner() {
    var el = document.getElementById("synergy-dpdp-banner");
    if (el) el.remove();
  }

  function ensureReopenButton() {
    if (document.getElementById("synergy-dpdp-reopen")) return;
    var btn = document.createElement("button");
    btn.id = "synergy-dpdp-reopen";
    btn.type = "button";
    btn.title = "Modify or withdraw privacy consent";
    btn.innerHTML = '<span style="color:#ff5e14;">&#x1F6E1;</span><span>' + COPY.en.reopenLabel + "</span>";
    btn.addEventListener("click", function () {
      showBanner("en", true);
    });
    document.body.appendChild(btn);
  }

  function showBanner(lang, startOpenPrefs) {
    injectStyles();
    removeBanner();

    var t = COPY[lang] || COPY.en;
    var saved = getSavedConsent() || {
      assistantPrefs: true,
      analytics: false,
      marketing: false,
    };

    var banner = document.createElement("div");
    banner.id = "synergy-dpdp-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", t.badge);

    banner.innerHTML =
      '<div class="sba-dpdp-top">' +
      '  <div class="sba-dpdp-badge-wrap">' +
      '    <span class="sba-dpdp-badge">&#x1F6E1; &#x1F1EE;&#x1F1F3; ' + t.badge + "</span>" +
      '    <span class="sba-dpdp-sub">&bull; ' + t.subtitle + "</span>" +
      "  </div>" +
      '  <div class="sba-dpdp-lang">' +
      '    <button type="button" data-lang="en" class="' + (lang === "en" ? "active" : "") + '">English</button>' +
      '    <button type="button" data-lang="hi" class="' + (lang === "hi" ? "active" : "") + '">&#2361;&#2367;&#2344;&#2381;&#2342;&#2368;</button>' +
      "  </div>" +
      "</div>" +
      '<p class="sba-dpdp-body">' + t.body + "</p>" +
      '<div class="sba-dpdp-links">' +
      '  <div class="sba-dpdp-link-group">' +
      '    <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">' + t.privacy + "</a>" +
      '    <a href="/terms-of-service" target="_blank" rel="noopener noreferrer">' + t.terms + "</a>" +
      '    <a href="/privacy-policy#grievance" target="_blank" rel="noopener noreferrer">' + t.grievance + "</a>" +
      '    <a href="/privacy-rights" target="_blank" rel="noopener noreferrer">' + t.erasure + "</a>" +
      "  </div>" +
      '  <button type="button" id="sba-dpdp-toggle-prefs" class="sba-dpdp-custom-btn">&#9881; ' + t.customize + " &#9662;</button>" +
      "</div>" +
      '<div id="sba-dpdp-prefs" class="sba-dpdp-prefs' + (startOpenPrefs ? " open" : "") + '">' +
      '  <div class="sba-dpdp-pref-row"><div><strong>' + t.essentialTitle + "</strong><span>" + t.essentialDesc + '</span></div><div class="sba-dpdp-always">' + t.alwaysOn + "</div></div>" +
      '  <div class="sba-dpdp-pref-row"><div><strong>' + t.chatTitle + "</strong><span>" + t.chatDesc + '</span></div><input id="sba-pref-chat" type="checkbox" class="sba-dpdp-toggle"' + (saved.assistantPrefs ? " checked" : "") + "></div>" +
      '  <div class="sba-dpdp-pref-row"><div><strong>' + t.analyticsTitle + "</strong><span>" + t.analyticsDesc + '</span></div><input id="sba-pref-analytics" type="checkbox" class="sba-dpdp-toggle"' + (saved.analytics ? " checked" : "") + "></div>" +
      '  <div class="sba-dpdp-pref-row"><div><strong>' + t.marketingTitle + "</strong><span>" + t.marketingDesc + '</span></div><input id="sba-pref-marketing" type="checkbox" class="sba-dpdp-toggle"' + (saved.marketing ? " checked" : "") + "></div>" +
      "</div>" +
      '<div class="sba-dpdp-actions">' +
      '  <button type="button" id="sba-dpdp-reject" class="sba-dpdp-btn sba-dpdp-btn-reject">' + t.reject + "</button>" +
      '  <button type="button" id="sba-dpdp-save" class="sba-dpdp-btn sba-dpdp-btn-save">' + t.save + "</button>" +
      '  <button type="button" id="sba-dpdp-accept" class="sba-dpdp-btn sba-dpdp-btn-accept">' + t.accept + "</button>" +
      "</div>";

    document.body.appendChild(banner);

    var prefsEl = document.getElementById("sba-dpdp-prefs");
    var toggleBtn = document.getElementById("sba-dpdp-toggle-prefs");
    if (toggleBtn && prefsEl) {
      toggleBtn.addEventListener("click", function () {
        prefsEl.classList.toggle("open");
      });
    }

    var langBtns = banner.querySelectorAll("[data-lang]");
    langBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        showBanner(btn.getAttribute("data-lang"), prefsEl.classList.contains("open"));
      });
    });

    document.getElementById("sba-dpdp-reject").addEventListener("click", function () {
      saveConsent({ assistantPrefs: false, analytics: false, marketing: false }, "reject_all", lang);
      removeBanner();
      ensureReopenButton();
    });

    document.getElementById("sba-dpdp-save").addEventListener("click", function () {
      saveConsent({
        assistantPrefs: document.getElementById("sba-pref-chat").checked,
        analytics: document.getElementById("sba-pref-analytics").checked,
        marketing: document.getElementById("sba-pref-marketing").checked,
      }, "save_preferences", lang);
      removeBanner();
      ensureReopenButton();
    });

    document.getElementById("sba-dpdp-accept").addEventListener("click", function () {
      saveConsent({ assistantPrefs: true, analytics: true, marketing: true }, "accept_all", lang);
      removeBanner();
      ensureReopenButton();
    });
  }

  window.openSynergyPrivacyConsent = function (lang) {
    showBanner(lang || "en", true);
  };

  function init() {
    var existing = getSavedConsent();
    if (existing) {
      window.synergyConsent = existing;
      injectStyles();
      ensureReopenButton();
    } else {
      showBanner("en", false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
