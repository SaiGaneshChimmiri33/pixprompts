// Shared: mobile menu + success/error banners after form posts.
(function () {
  var nav = document.querySelector(".nav"), btn = document.querySelector(".burger");
  if (nav && btn) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.focus(); }
    });
    nav.querySelectorAll(".menu a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); });
    });
  }
  var q = new URLSearchParams(location.search);
  var key = q.get("subscribed") ? "subscribed" : q.get("sent") ? "sent" : q.get("error") ? "error" : "";
  if (key) document.querySelectorAll('[data-flash="' + key + '"]').forEach(function (el) { el.classList.add("show"); });
})();

// Google Analytics 4: load only after Cookiebot statistics consent.
(function () {
  var measurementId = "G-LDFVJ9PDYX";
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  // Set privacy-first defaults before the Google tag can load.
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    functionality_storage: "denied",
    personalization_storage: "denied",
    security_storage: "granted",
    wait_for_update: 500
  });
  window.gtag("set", "ads_data_redaction", true);

  var analyticsLoaded = false;

  function applyConsent() {
    if (!window.Cookiebot || !window.Cookiebot.consent) return;

    var consent = window.Cookiebot.consent;
    var statisticsAllowed = consent.statistics === true;
    var marketingAllowed = consent.marketing === true;
    var preferencesAllowed = consent.preferences === true;

    window.gtag("consent", "update", {
      analytics_storage: statisticsAllowed ? "granted" : "denied",
      ad_storage: marketingAllowed ? "granted" : "denied",
      ad_user_data: marketingAllowed ? "granted" : "denied",
      ad_personalization: marketingAllowed ? "granted" : "denied",
      functionality_storage: preferencesAllowed ? "granted" : "denied",
      personalization_storage: preferencesAllowed ? "granted" : "denied"
    });

    if (!statisticsAllowed || analyticsLoaded) return;

    analyticsLoaded = true;
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    script.onload = function () {
      window.gtag("js", new Date());
      window.gtag("config", measurementId, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });
    };
    document.head.appendChild(script);
  }

  window.addEventListener("CookiebotOnConsentReady", applyConsent, false);
  window.addEventListener("CookiebotOnAccept", applyConsent, false);
  window.addEventListener("CookiebotOnDecline", applyConsent, false);

  // Handle returning visitors if Cookiebot finished before this deferred file ran.
  if (window.Cookiebot && window.Cookiebot.hasResponse) applyConsent();
})();
