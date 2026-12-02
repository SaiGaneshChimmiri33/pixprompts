/* PixPrompts share buttons (shown under guides). Follow links are plain HTML in each page footer. */
(function () {
  function link(href, text, label) {
    var a = document.createElement("a");
    a.className = "sp-pill"; a.href = href; a.textContent = text;
    a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", label);
    return a;
  }
  // ---------- 2) Share buttons under articles ----------
  var article = document.querySelector("article.doc");
  if (article) {
    var canon = document.querySelector('link[rel="canonical"]');
    var url = canon && canon.href ? canon.href : location.origin + location.pathname;
    var og = document.querySelector('meta[property="og:image"]');
    var img = og ? og.content : "";
    var title = document.title;
    var enc = encodeURIComponent;

    var wrap = document.createElement("div");
    wrap.className = "share-box";
    var h = document.createElement("h3");
    h.textContent = "Share this guide";
    var row = document.createElement("div");
    row.className = "share-row";

    row.appendChild(link("https://wa.me/?text=" + enc(title + " " + url), "WhatsApp", "Share on WhatsApp"));
    row.appendChild(link("https://pinterest.com/pin/create/button/?url=" + enc(url) + "&media=" + enc(img) + "&description=" + enc(title), "Pinterest", "Share on Pinterest"));
    row.appendChild(link("https://twitter.com/intent/tweet?url=" + enc(url) + "&text=" + enc(title), "X", "Share on X"));
    row.appendChild(link("https://www.facebook.com/sharer/sharer.php?u=" + enc(url), "Facebook", "Share on Facebook"));

    var copy = document.createElement("button");
    copy.type = "button";
    copy.className = "sp-pill";
    copy.textContent = "Copy link";
    copy.addEventListener("click", function () {
      function done() { copy.textContent = "Link copied"; setTimeout(function () { copy.textContent = "Copy link"; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { window.prompt("Copy this link:", url); });
      } else {
        window.prompt("Copy this link:", url);
      }
    });
    row.appendChild(copy);

    wrap.appendChild(h);
    wrap.appendChild(row);
    article.parentNode.insertBefore(wrap, article.nextSibling);
  }
})();
