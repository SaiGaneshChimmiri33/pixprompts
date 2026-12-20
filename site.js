// Shared site interactions and privacy-first Google Analytics consent.
(function () {
  var nav = document.querySelector(".nav"), btn = document.querySelector(".burger");
  if (nav) {
    var menu = nav.querySelector(".menu");
    if (menu && !menu.querySelector('a[href="/login"], a[href="/account"]')) {
      var accountLink = document.createElement("a");
      accountLink.href = "/login";
      accountLink.textContent = "Log in";
      menu.appendChild(accountLink);
    }
    var accountNavLink = menu && menu.querySelector('a[href="/login"], a[href="/account"]');
    if (accountNavLink) {
      function setAccountNav(signedIn) {
        accountNavLink.href = signedIn ? "/account" : "/login";
        accountNavLink.textContent = signedIn ? "My Account" : "Log in";
        accountNavLink.setAttribute("aria-label", signedIn ? "My PixPrompts account" : "Log in to PixPrompts");
      }
      function loadAccountNavigation() {
        fetch("/api/auth-config", { cache: "no-store" })
          .then(function (response) {
            if (!response.ok) throw new Error("Account configuration unavailable");
            return response.json();
          })
          .then(function (config) {
            if (!config || !config.url || !config.anonKey) return;
            function connect() {
              if (!window.supabase || !window.supabase.createClient) return;
              var supabaseClient = window.supabase.createClient(config.url, config.anonKey, {
                auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, flowType: "pkce" }
              });
              supabaseClient.auth.getSession().then(function (result) {
                if (!result.error) setAccountNav(!!(result.data && result.data.session));
              }).catch(function () {});
              supabaseClient.auth.onAuthStateChange(function (_event, session) {
                setAccountNav(!!session);
              });
            }
            if (window.supabase && window.supabase.createClient) {
              connect();
              return;
            }
            var script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
            script.async = true;
            script.onload = connect;
            script.onerror = function () {};
            document.head.appendChild(script);
          })
          .catch(function () {});
      }
      loadAccountNavigation();
    }
  }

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

// First-party consent UI. GA4 is not requested until the visitor opts in.
(function () {
  "use strict";
  var measurementId = "G-LDFVJ9PDYX";
  var storageKey = "pixprompts_analytics_consent";
  var choice = null;
  try { choice = window.localStorage.getItem(storageKey); } catch (e) {}

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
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
  function setConsent(accepted) {
    choice = accepted ? "accepted" : "rejected";
    try { window.localStorage.setItem(storageKey, choice); } catch (e) {}
    window.gtag("consent", "update", {
      analytics_storage: accepted ? "granted" : "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied"
    });
    if (accepted) loadAnalytics();
    hideBanner();
  }

  function loadAnalytics() {
    if (analyticsLoaded) return;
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
    script.onerror = function () { analyticsLoaded = false; };
    document.head.appendChild(script);
  }

  var style = document.createElement("style");
  style.textContent = [
    "#pp-consent{position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;max-width:760px;margin:0 auto;padding:20px 22px;background:#fff;border:1px solid #e7e0d8;border-radius:16px;box-shadow:0 12px 44px rgba(20,16,12,.2);color:#171513;font:14px/1.55 Inter,Arial,sans-serif}",
    "#pp-consent[hidden]{display:none}#pp-consent p{margin:0 0 14px}#pp-consent a{color:#a43d12;text-decoration:underline}",
    "#pp-consent .pp-actions{display:flex;gap:10px;flex-wrap:wrap}#pp-consent button{border:1px solid #171513;border-radius:999px;padding:10px 16px;font:600 13px Inter,Arial,sans-serif;cursor:pointer}",
    "#pp-consent .pp-accept{background:#171513;color:#fff}#pp-consent .pp-reject{background:#fff;color:#171513}",
    "@media(max-width:480px){#pp-consent{left:10px;right:10px;bottom:10px;padding:16px}#pp-consent .pp-actions button{flex:1}}"
  ].join("");
  document.head.appendChild(style);

  var banner = document.createElement("section");
  banner.id = "pp-consent";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-label", "Privacy and analytics choices");
  banner.setAttribute("aria-live", "polite");
  banner.hidden = true;
  banner.innerHTML = '<p><strong>Your privacy matters.</strong> PixPrompts uses optional Google Analytics to understand how the site is used. Analytics stays off unless you choose to allow it. You can change your choice at any time. <a href="/privacy">Privacy policy</a>.</p><div class="pp-actions"><button type="button" class="pp-accept">Accept analytics</button><button type="button" class="pp-reject">Reject optional analytics</button></div>';
  document.body.appendChild(banner);

  function hideBanner() { banner.hidden = true; }
  function showBanner() { banner.hidden = false; }
  banner.querySelector(".pp-accept").addEventListener("click", function () { setConsent(true); });
  banner.querySelector(".pp-reject").addEventListener("click", function () { setConsent(false); });
  window.PixPromptsConsent = {
    open: function () { showBanner(); },
    getChoice: function () { return choice; }
  };

  if (choice === "accepted") {
    window.gtag("consent", "update", { analytics_storage: "granted" });
    loadAnalytics();
  } else {
    window.gtag("consent", "update", { analytics_storage: "denied" });
    showBanner();
  }
})();