// Synergy Brand Architect - DPDP Privacy & Cookie Consent Banner
(function () {
  var STORAGE_KEY = "synergy_dpdp_consent_v1";

  // Do not show banner inside /admin
  if (window.location.pathname.indexOf("/admin") === 0) return;
  if (window.__synergyDpdpBannerInit) return;
  window.__synergyDpdpBannerInit = true;

  function getSavedConsent() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveConsent(choice) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ choice: choice, timestamp: Date.now() })
      );
    } catch (e) {
      // ignore storage errors
    }
  }

  function removeBanner() {
    var el = document.getElementById("synergy-dpdp-banner");
    if (el) el.remove();
  }

  function showBanner() {
    if (document.getElementById("synergy-dpdp-banner")) return;

    var banner = document.createElement("div");
    banner.id = "synergy-dpdp-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Privacy and Data Consent Notice");
    banner.style.cssText = [
      "position:fixed",
      "left:20px",
      "right:20px",
      "bottom:20px",
      "max-width:720px",
      "margin:0 auto",
      "background:rgba(18,18,18,0.98)",
      "color:#f1f5f9",
      "border:1px solid rgba(255,94,20,0.45)",
      "border-radius:16px",
      "padding:18px 22px",
      "box-shadow:0 16px 40px rgba(0,0,0,0.65)",
      "z-index:999998",
      "font-family:inherit",
      "font-size:13.5px",
      "line-height:1.5",
      "backdrop-filter:blur(12px)",
    ].join(";");

    banner.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">' +
      '  <div style="flex:1 1 360px;">' +
      '    <strong style="color:#fff;font-size:14px;display:block;margin-bottom:4px;">Privacy Notice (DPDP Act, 2023)</strong>' +
      '    <span style="color:#cbd5e1;">We use essential browser storage for security (Turnstile) and widget state. Form, career, comment, and AI chat data are processed only with your consent. Read our ' +
      '    <a href="/privacy-policy" style="color:#ff5e14;text-decoration:underline;font-weight:600;">Privacy Notice</a>.</span>' +
      "  </div>" +
      '  <div style="display:flex;gap:8px;flex-shrink:0;">' +
      '    <button type="button" id="synergy-dpdp-reject" style="background:#262626;color:#e2e8f0;border:1px solid #404040;border-radius:10px;padding:8px 14px;font-size:12.5px;font-weight:600;cursor:pointer;">Essential Only</button>' +
      '    <button type="button" id="synergy-dpdp-accept" style="background:#ff5e14;color:#fff;border:none;border-radius:10px;padding:8px 16px;font-size:12.5px;font-weight:700;cursor:pointer;">Accept</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(banner);

    var acceptBtn = document.getElementById("synergy-dpdp-accept");
    var rejectBtn = document.getElementById("synergy-dpdp-reject");
    if (acceptBtn) {
      acceptBtn.addEventListener("click", function () {
        saveConsent("accepted");
        removeBanner();
      });
    }
    if (rejectBtn) {
      rejectBtn.addEventListener("click", function () {
        saveConsent("essential_only");
        removeBanner();
      });
    }
  }

  // Expose helper so users can reopen preferences if needed
  window.openSynergyPrivacyConsent = showBanner;

  if (!getSavedConsent()) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", showBanner);
    } else {
      showBanner();
    }
  }
})();
