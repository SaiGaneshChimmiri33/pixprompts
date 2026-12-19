// Prompt library: search, filter, copy. Starts from the prompts baked into the
// page (#seed), then swaps in the live list from /api/prompts when it exists.
(function () {
  var SUF = " Keep my face, features and the photo's original details unchanged. Aim for a natural, recognisable result; AI tools may still change some details.";
  var IC = { "Portraits": "✨", "Vintage": "📷", "Festival": "🪔", "Cinematic": "🎬", "Professional": "💼", "3D & toy": "🧸", "Art styles": "🎨", "Couples": "💞", "Quick fixes": "⚡", "Cricket Fans": "🏏", "Cricket Moments": "🏆", "Male Models": "👨", "Female Models": "👩", "Couple Prompts": "💞" };
  var grid = document.getElementById("grid"), chips = document.getElementById("chips"), count = document.getElementById("count");
  var input = document.getElementById("q"), keep = document.getElementById("keepface"), toolFilter = document.getElementById("tool-filter"), photoFilter = document.getElementById("photo-filter");
  if (!grid) return;

  var P = [], cats = ["All"], cur = "All", q = "", selectedTool = "All", selectedPhoto = "All", favoritesOnly = false;
  var favoriteKey = "pixprompts-favorites-v1", favorites = {};
  try { favorites = JSON.parse(localStorage.getItem(favoriteKey) || "{}") || {}; } catch (e) { favorites = {}; }
  function saveFavorites() { try { localStorage.setItem(favoriteKey, JSON.stringify(favorites)); } catch (e) {} }
  function isFavorite(p) { return !!favorites[p.id || slug(p.title)]; }
  var modal = document.createElement("dialog");
  modal.className = "prompt-dialog";
  modal.setAttribute("aria-labelledby", "prompt-dialog-title");
  modal.innerHTML = '<div class="prompt-dialog-head"><div><p class="eyebrow">Full prompt</p><h2 id="prompt-dialog-title"></h2></div><button type="button" class="dialog-close" aria-label="Close prompt">×</button></div><p class="dialog-category"></p><div class="dialog-details"></div><div class="dialog-copy"></div><p class="dialog-tips" hidden></p><div class="dialog-actions"><button type="button" class="copy dialog-copy-btn">Copy prompt</button><button type="button" class="btn btn-line dialog-close-btn">Close</button></div>';
  document.body.appendChild(modal);
  var activePrompt = null;
  function norm(x) { return { id: x.id || slug(x.title || "prompt"), title: x.title, category: x.category, tools: x.tools || "All tools", colors: x.colors || ["#FFB6C9", "#8EC5FF"], text: x.text, featured: !!x.featured, creator: x.creator || "PixPrompts Team", tags: Array.isArray(x.tags) ? x.tags : [x.category], promptType: x.promptType || "Photo editing", referencePhoto: x.referencePhoto || "not-specified", aspectRatio: x.aspectRatio || null, tips: Array.isArray(x.tips) ? x.tips : [] }; }
  try { P = JSON.parse(document.getElementById("seed").textContent).map(norm); } catch (e) { P = []; }
  var BASE = P.slice(), EX = [];
  var NOTES = {
    "Cricket Fans": "Customizable cricket fan portraits using colour inspiration without copying official team logos, crests or kit designs.",
    "Cricket Moments": "These use fictional cricketers, never real players or celebrities, so your photos stay respectful and safe to share."
  };
  var note = document.createElement("p"); note.className = "catnote"; note.hidden = true;
  if (chips && chips.parentNode) chips.parentNode.insertBefore(note, chips.nextSibling);
  function withExtra(list) {
    var out = list.slice(), index = {};
    out.forEach(function (p, i) { index[p.title.toLowerCase()] = i; });
    EX.forEach(function (extra) {
      var key = extra.title.toLowerCase();
      if (index[key] === undefined) { index[key] = out.length; out.push(extra); return; }
      out[index[key]] = Object.assign({}, extra, out[index[key]]);
    });
    return out;
  }
  function rebuild() { P = withExtra(BASE); setCats(); if (cats.indexOf(cur) < 0) cur = "All"; drawChips(); render(); stats(); }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function primaryTool(t) {
    if (!t || t === "All tools") return "ChatGPT";
    var tools = t.split(",").map(function (v) { return v.trim(); });
    return tools[0] || "ChatGPT";
  }
  function toolUrl(t) {
    return { "ChatGPT": "https://chatgpt.com/", "Gemini": "https://gemini.google.com/app", "Midjourney": "https://www.midjourney.com/", "Meta AI": "https://www.meta.ai/" }[t] || "https://chatgpt.com/";
  }
  function setCats() { cats = ["All"].concat(P.map(function (p) { return p.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; })); }
  function stats() { var a = document.getElementById("n1"), b = document.getElementById("n2"); if (a) a.textContent = P.length; if (b) b.textContent = cats.length - 1; }

  function drawChips() {
    chips.innerHTML = cats.map(function (c) { return '<button type="button" class="chip" aria-pressed="' + (c === cur) + '" data-c="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
  }
  function tagMarkup(p) { return '<div class="prompt-tags" aria-label="Prompt tags">' + (p.tags || []).map(function (tag) { return '<span class="prompt-tag">#' + esc(tag) + '</span>'; }).join("") + '</div>'; }
  function card(p, i) {
    return '<article class="pcard"><div class="sw" style="--c1:' + p.colors[0] + ";--c2:" + p.colors[1] + '">' +
      (p.featured ? '<span class="featured-tag">✦ Featured</span>' : '') + '<span class="tag">' + esc(p.category) + "</span><i aria-hidden=\"true\">" + (IC[p.category] || "🎨") + "</i>" +
      (p.id === "seed2" ? '<div class="before-after" role="button" tabindex="0" aria-label="Golden hour portrait comparison. Hover to see the after image, or tap to toggle on touch screens." aria-pressed="false"><img class="compare-before" src="/assets/images/compare/golden-hour-before(1).webp" alt="Before: portrait with soft, cooler, muted lighting" width="600" height="800" loading="lazy" decoding="async"><img class="compare-after" src="/assets/images/compare/golden-hour-after(1).webp" alt="After: same portrait with warm golden-hour light and richer colour" width="600" height="800" loading="lazy" decoding="async"><span class="compare-label compare-before-label">Before</span><span class="compare-label compare-after-label">After</span><span class="compare-hint">Hover or tap to compare</span></div>' : '') + "</div>" +
      '<div class="pb"><div class="card-title-row"><h3>' + esc(p.title) + '</h3><button type="button" class="favorite' + (isFavorite(p) ? ' is-favorite' : '') + '" data-i="' + i + '" aria-label="' + (isFavorite(p) ? 'Remove from' : 'Add to') + ' favourites" aria-pressed="' + isFavorite(p) + '">' + (isFavorite(p) ? '♥' : '♡') + '</button></div><p class="ptxt">' + esc(p.text) + "</p>" +
      '<div class="prow"><span class="tools">' + esc(p.tools) + "</span>" + ('<a class="open" href="#" data-i="' + i + '">Open in ' + esc(primaryTool(p.tools)) + '</a>') + "</div>" +
      '<div class="card-actions"><button type="button" class="view-prompt" data-i="' + i + '">View full prompt</button><button type="button" class="copy" data-i="' + i + '">Copy prompt</button></div></div></article>';
  }
  function render() {
    var list = P.map(function (p, i) { return [p, i]; }).filter(function (x) {
      var p = x[0], t = (p.title + " " + p.category + " " + p.tools + " " + p.text + " " + (p.tags || []).join(" ") + " " + p.promptType + " " + (p.aspectRatio || "")).toLowerCase();
      return (cur === "All" || p.category === cur) && (!q || t.indexOf(q) > -1) && (!favoritesOnly || isFavorite(p)) && (selectedTool === "All" || p.tools === "All tools" || p.tools.split(",").some(function (tool) { return tool.trim() === selectedTool; })) && (selectedPhoto === "All" || p.referencePhoto === selectedPhoto);
    }).sort(function (a, b) { return (b[0].featured ? 1 : 0) - (a[0].featured ? 1 : 0); });
    note.textContent = NOTES[cur] || ""; note.hidden = !NOTES[cur];
    count.textContent = list.length + (list.length === 1 ? " prompt" : " prompts");
    var favButton = document.getElementById("favorites-toggle");
    if (favButton) { favButton.setAttribute("aria-pressed", favoritesOnly); favButton.textContent = (favoritesOnly ? "♥ Showing favourites" : "♡ Favourites") + " (" + Object.keys(favorites).filter(function (k) { return favorites[k]; }).length + ")"; }
    grid.innerHTML = list.length ? list.map(function (x) { return card(x[0], x[1]); }).join("") :
      '<div class="empty">' + (favoritesOnly ? 'No favourites saved yet. Tap the heart on any prompt card to save it here.' : 'No prompts match that search. Try a shorter word or pick another category.') + '</div>';
  }
  function toast() {
    var t = document.getElementById("toast"); t.classList.add("show"); clearTimeout(toast.h);
    toast.h = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }
  function copyText(t) {
    return Promise.resolve().then(function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(t).catch(function () { return fallbackCopy(t); });
      }
      return fallbackCopy(t);
    });
  }
  function fallbackCopy(t) {
    var a = document.createElement("textarea");
    a.value = t; a.setAttribute("readonly", "");
    a.style.position = "fixed"; a.style.left = "-9999px"; a.style.top = "0";
    document.body.appendChild(a);
    a.focus(); a.select(); a.setSelectionRange(0, a.value.length);
    var ok = false;
    try { ok = document.execCommand("copy"); }
    finally { document.body.removeChild(a); }
    return ok ? Promise.resolve() : Promise.reject(new Error("Clipboard copy was not permitted"));
  }

  function promptText(item) {
    if (!keep.checked) return item.text;
    var alreadyPreservesIdentity = /\b(?:keep|preserve|retain)\b.{0,90}\b(?:face|identity|facial features|features)\b.{0,70}\b(?:unchanged|same|accurate|recognisable|recognizable|preserved)\b/i.test(item.text);
    return item.text + (alreadyPreservesIdentity ? "" : SUF);
  }
  function showPrompt(item) {
    activePrompt = item;
    modal.querySelector("#prompt-dialog-title").textContent = item.title;
    modal.querySelector(".dialog-category").textContent = item.category + " · " + item.tools;
    modal.querySelector(".dialog-copy").textContent = item.text;
    var details = modal.querySelector(".dialog-details");
    details.innerHTML = '<p><strong>Published by:</strong> ' + esc(item.creator) + '</p><p><strong>Type:</strong> ' + esc(item.promptType) + '</p><p><strong>Reference photo:</strong> ' + (item.referencePhoto === "required" ? "Required" : "Not required") + '</p><p><strong>Aspect ratio:</strong> ' + esc(item.aspectRatio || "Not specified in prompt") + '</p>' + (item.tags || []).length ? '<div class="prompt-tags">' + item.tags.map(function(tag){return '<span class="prompt-tag">#'+esc(tag)+'</span>';}).join("") + '</div>' : "";
    var tips = modal.querySelector(".dialog-tips"); tips.textContent = (item.tips || []).join(" "); tips.hidden = !item.tips || !item.tips.length;
    if (!modal.open) modal.showModal();
  }
  modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.closest(".dialog-close") || e.target.closest(".dialog-close-btn")) modal.close();
    var copyButton = e.target.closest(".dialog-copy-btn");
    if (copyButton && activePrompt) copyText(promptText(activePrompt)).then(function () { copyButton.textContent = "Copied ✓"; copyButton.classList.add("ok"); toast(); setTimeout(function () { copyButton.textContent = "Copy prompt"; copyButton.classList.remove("ok"); }, 1600); }).catch(function () { copyButton.textContent = "Copy not available"; });
  });
  grid.addEventListener("click", function (e) {
    var comparison = e.target.closest(".before-after");
    if (comparison) {
      comparison.classList.toggle("is-after");
      comparison.setAttribute("aria-pressed", comparison.classList.contains("is-after") ? "true" : "false");
      return;
    }
    var favorite = e.target.closest(".favorite");
    if (favorite) {
      var favItem = P[+favorite.dataset.i];
      if (favItem) { var key = favItem.id || slug(favItem.title); if (favorites[key]) delete favorites[key]; else favorites[key] = true; saveFavorites(); render(); }
      return;
    }
    var view = e.target.closest(".view-prompt");
    if (view) { var viewItem = P[+view.dataset.i]; if (viewItem) showPrompt(viewItem); return; }
    var open = e.target.closest(".open");
    if (open) {
      e.preventDefault();
      var item = P[+open.dataset.i];
      if (item) { var target = primaryTool(item.tools); var url = toolUrl(target); if (target === "ChatGPT") url += "?q=" + encodeURIComponent(promptText(item)); window.open(url, "_blank", "noopener"); }
      return;
    }
    var b = e.target.closest(".copy"); if (!b) return;
    copyText(promptText(P[+b.dataset.i])).then(function () {
      b.textContent = "Copied ✓"; b.classList.add("ok"); toast();
      setTimeout(function () { b.textContent = "Copy prompt"; b.classList.remove("ok"); }, 1600);
    }).catch(function () { b.textContent = "Press and hold to copy"; });
  });
  grid.addEventListener("keydown", function (e) {
    var comparison = e.target.closest(".before-after");
    if (comparison && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      comparison.classList.toggle("is-after");
      comparison.setAttribute("aria-pressed", comparison.classList.contains("is-after") ? "true" : "false");
    }
  });
  var favoritesToggle = document.getElementById("favorites-toggle");
  if (favoritesToggle) favoritesToggle.addEventListener("click", function () { favoritesOnly = !favoritesOnly; render(); });
  chips.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (!b) return; cur = b.dataset.c; drawChips(); render(); });
  if (toolFilter) toolFilter.addEventListener("change", function () { selectedTool = toolFilter.value; render(); });
  if (photoFilter) photoFilter.addEventListener("change", function () { selectedPhoto = photoFilter.value; render(); });
  var searchTimer;
  input.addEventListener("input", function (e) {
    q = e.target.value.trim().toLowerCase();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(render, 120);
  });

  // Popular-style cards jump to the library with that category selected.
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () {
      var c = a.getAttribute("data-cat");
      if (cats.indexOf(c) > -1) { cur = c; q = ""; input.value = ""; } else { cur = "All"; q = c.toLowerCase(); input.value = c; }
      drawChips(); render();
    });
  });

  setCats(); drawChips(); render(); stats();

  fetch("/prompts-extra.json?v=7").then(function (r) { return r.json(); }).then(function (d) {
    if (Array.isArray(d)) { EX = d.filter(function (x) { return x && x.title && x.text && x.category && x.published !== false; }).map(norm); rebuild(); }
  }).catch(function () {});

  fetch("/api/prompts").then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !Array.isArray(d.prompts) || !d.prompts.length) return;
    var defaults = BASE.slice();
    BASE = d.prompts.map(function (remote) {
      var item = norm(remote);
      var fallback = defaults.find(function (p) { return p.title.toLowerCase() === item.title.toLowerCase(); });
      if (!fallback) return item;
      return Object.assign({}, fallback, item);
    });
    rebuild();
  }).catch(function () {});
})();
