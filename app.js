// Prompt library: search, filter, copy. Starts from the prompts baked into the
// page (#seed), then swaps in the live list from /api/prompts when it exists.
(function () {
  var SUF = " Keep my face, features and the photo's original details unchanged. Aim for a natural, recognisable result; AI tools may still change some details.";
  var IC = { "Portraits": "✨", "Vintage": "📷", "Festival": "🪔", "Cinematic": "🎬", "Professional": "💼", "3D & toy": "🧸", "Art styles": "🎨", "Couples": "💞", "Quick fixes": "⚡", "IPL Teams": "🏏", "Political Parties": "🗳️", "Andhra Pradesh Parties": "🗳️", "Cricket Moments": "🏆", "Male Models": "👨", "Female Models": "👩", "Couple Prompts": "💞" };
  var grid = document.getElementById("grid"), chips = document.getElementById("chips"), count = document.getElementById("count");
  var input = document.getElementById("q"), keep = document.getElementById("keepface");
  if (!grid) return;

  var P = [], cats = ["All"], cur = "All", q = "", favoritesOnly = false;
  var favoriteKey = "pixprompts-favorites-v1", favorites = {};
  try { favorites = JSON.parse(localStorage.getItem(favoriteKey) || "{}") || {}; } catch (e) { favorites = {}; }
  function saveFavorites() { try { localStorage.setItem(favoriteKey, JSON.stringify(favorites)); } catch (e) {} }
  function isFavorite(p) { return !!favorites[p.id || slug(p.title)]; }
  var modal = document.createElement("dialog");
  modal.className = "prompt-dialog";
  modal.setAttribute("aria-labelledby", "prompt-dialog-title");
  modal.innerHTML = '<div class="prompt-dialog-head"><div><p class="eyebrow">Full prompt</p><h2 id="prompt-dialog-title"></h2></div><button type="button" class="dialog-close" aria-label="Close prompt">×</button></div><p class="dialog-category"></p><div class="dialog-copy"></div><div class="dialog-actions"><button type="button" class="copy dialog-copy-btn">Copy prompt</button><button type="button" class="btn btn-line dialog-close-btn">Close</button></div>';
  document.body.appendChild(modal);
  var activePrompt = null;
  function norm(x) { return { id: x.id || slug(x.title || "prompt"), title: x.title, category: x.category, tools: x.tools || "All tools", colors: x.colors || ["#FFB6C9", "#8EC5FF"], text: x.text, image: x.image || "", imageAlt: String(x.imageAlt || ("Sample result for " + (x.title || "prompt"))).slice(0, 160), imageSpriteIndex: Number.isInteger(x.imageSpriteIndex) && x.imageSpriteIndex >= 0 && x.imageSpriteIndex < 16 ? x.imageSpriteIndex : null, exampleImages: Array.isArray(x.exampleImages) ? x.exampleImages : [], summary: x.summary || "", layout: x.layout || "", featured: !!x.featured }; }
  try { P = JSON.parse(document.getElementById("seed").textContent).map(norm); } catch (e) { P = []; }
  var BASE = P.slice(), EX = [];
  var NOTES = {
    "Political Parties": "Fan-style visual themes for the six parties the Election Commission of India recognises as national parties, listed alphabetically. PixPrompts is not affiliated with or endorsing any party. Please don't use these images to mislead people or imply anyone's support.",
    "Andhra Pradesh Parties": "Fan-style visual themes for the three Andhra Pradesh-based parties recognised by the Election Commission as state parties, listed alphabetically. National parties active in the state, such as BJP, INC and CPI(M), are under Political Parties. PixPrompts is not affiliated with or endorsing any party. Please don't use these images to mislead people or imply anyone's support.",
    "IPL Teams": "Fan-style prompts based on each team's latest official jersey. PixPrompts is not affiliated with the IPL, the BCCI or any team.",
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
      var i = index[key], current = out[i];
      var merged = Object.assign({}, extra, current);
      if (!current.layout && extra.layout) merged.layout = extra.layout;
      if (!current.summary && extra.summary) merged.summary = extra.summary;
      if ((!current.exampleImages || !current.exampleImages.length) && extra.exampleImages && extra.exampleImages.length) merged.exampleImages = extra.exampleImages;
      if (!Number.isInteger(current.imageSpriteIndex) && Number.isInteger(extra.imageSpriteIndex)) merged.imageSpriteIndex = extra.imageSpriteIndex;
      out[i] = merged;
    });
    return out;
  }
  function rebuild() { P = withExtra(BASE); setCats(); if (cats.indexOf(cur) < 0) cur = "All"; drawChips(); render(); stats(); }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function chatOk(t) { return t.indexOf("ChatGPT") > -1 || t === "All tools"; }
  function setCats() { cats = ["All"].concat(P.map(function (p) { return p.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; })); }
  function stats() { var a = document.getElementById("n1"), b = document.getElementById("n2"); if (a) a.textContent = P.length; if (b) b.textContent = cats.length - 1; }

  function drawChips() {
    chips.innerHTML = cats.map(function (c) { return '<button type="button" class="chip" aria-pressed="' + (c === cur) + '" data-c="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
  }
  function card(p, i) {
    if (p.layout === "showcase" && p.exampleImages.length >= 2) {
      var samples = p.exampleImages.slice(0, 2).map(function (sample) {
        var col = Math.max(0, Math.min(3, Number(sample.spriteCol) || 0));
        var row = Math.max(0, Math.min(3, Number(sample.spriteRow) || 0));
        var src = typeof sample.src === "string" && /^\/assets\/[\w./-]+$/.test(sample.src) && sample.src.indexOf("..") === -1 ? sample.src : "";
        var photo = src ? '<img src="' + esc(src) + '" alt="' + esc(sample.alt || (p.title + " example")) + '" loading="lazy" decoding="async">' : "";
        return '<div class="showcase-example">' + photo + '<span class="showcase-example-label">' + esc(sample.label || "Example") + '</span></div>';
      }).join("");
      return '<article class="pcard showcase-card"><div class="showcase-pair">' + samples + '</div>' +
        '<div class="showcase-body"><div class="showcase-heading"><span class="showcase-sparkle" aria-hidden="true">✦</span><h3>' + esc(p.title) + '</h3></div>' +
        '<p class="showcase-subtitle">' + esc(p.summary || "Two stunning examples · One powerful prompt") + '</p>' +
        '<p class="showcase-prompt">' + esc(p.text) + '</p>' +
        '<button type="button" class="copy showcase-copy" data-i="' + i + '"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="8" y="7" width="12" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Copy Prompt</button></div></article>';
    }
    var imageMarkup = Number.isInteger(p.imageSpriteIndex) ?
      '<div class="pi sprite-photo" role="img" aria-label="Portrait example for ' + esc(p.title) + '" style="background-position:' + ((p.imageSpriteIndex % 4) * 100 / 3) + '% ' + (Math.floor(p.imageSpriteIndex / 4) * 100 / 3) + '%"></div>' :
      (p.image ? '<img class="pi" src="' + esc(p.image) + '" alt="' + esc(p.imageAlt || ("Sample result for " + p.title)) + '" loading="lazy" decoding="async" onerror="this.remove()">' : '');
    return '<article class="pcard"><div class="sw" style="--c1:' + p.colors[0] + ";--c2:" + p.colors[1] + '">' + imageMarkup +
      (p.featured ? '<span class="featured-tag">✦ Featured</span>' : '') + '<span class="tag">' + esc(p.category) + "</span><i aria-hidden=\"true\">" + (IC[p.category] || "🎨") + "</i></div>" +
      '<div class="pb"><div class="card-title-row"><h3>' + esc(p.title) + '</h3><button type="button" class="favorite' + (isFavorite(p) ? ' is-favorite' : '') + '" data-i="' + i + '" aria-label="' + (isFavorite(p) ? 'Remove from' : 'Add to') + ' favourites" aria-pressed="' + isFavorite(p) + '">' + (isFavorite(p) ? '♥' : '♡') + '</button></div><p class="ptxt">' + esc(p.text) + "</p>" +
      '<div class="prow"><span class="tools">' + esc(p.tools) + "</span>" + (chatOk(p.tools) ? '<a class="open" href="#" data-i="' + i + '">Open in ChatGPT</a>' : "") + "</div>" +
      '<div class="card-actions"><button type="button" class="view-prompt" data-i="' + i + '">View full prompt</button><button type="button" class="copy" data-i="' + i + '">Copy prompt</button></div></div></article>';
  }
  function render() {
    var list = P.map(function (p, i) { return [p, i]; }).filter(function (x) {
      var p = x[0], t = (p.title + " " + p.category + " " + p.tools + " " + p.text).toLowerCase();
      return (cur === "All" || p.category === cur) && (!q || t.indexOf(q) > -1) && (!favoritesOnly || isFavorite(p));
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

  function promptText(item) { return item.text + (keep.checked ? SUF : ""); }
  function showPrompt(item) {
    activePrompt = item;
    modal.querySelector("#prompt-dialog-title").textContent = item.title;
    modal.querySelector(".dialog-category").textContent = item.category + " · " + item.tools;
    modal.querySelector(".dialog-copy").textContent = item.text;
    if (!modal.open) modal.showModal();
  }
  modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.closest(".dialog-close") || e.target.closest(".dialog-close-btn")) modal.close();
    var copyButton = e.target.closest(".dialog-copy-btn");
    if (copyButton && activePrompt) copyText(promptText(activePrompt)).then(function () { copyButton.textContent = "Copied ✓"; copyButton.classList.add("ok"); toast(); setTimeout(function () { copyButton.textContent = "Copy prompt"; copyButton.classList.remove("ok"); }, 1600); }).catch(function () { copyButton.textContent = "Copy not available"; });
  });
  grid.addEventListener("click", function (e) {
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
      if (item) window.open("https://chatgpt.com/?q=" + encodeURIComponent(promptText(item)), "_blank", "noopener");
      return;
    }
    var b = e.target.closest(".copy"); if (!b) return;
    copyText(promptText(P[+b.dataset.i])).then(function () {
      b.textContent = "Copied ✓"; b.classList.add("ok"); toast();
      setTimeout(function () { b.innerHTML = b.classList.contains("showcase-copy") ? '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="8" y="7" width="12" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Copy Prompt' : "Copy prompt"; b.classList.remove("ok"); }, 1600);
    }).catch(function () { b.textContent = "Press and hold to copy"; });
  });
  var favoritesToggle = document.getElementById("favorites-toggle");
  if (favoritesToggle) favoritesToggle.addEventListener("click", function () { favoritesOnly = !favoritesOnly; render(); });
  chips.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (!b) return; cur = b.dataset.c; drawChips(); render(); });
  input.addEventListener("input", function (e) { q = e.target.value.trim().toLowerCase(); render(); });

  // Popular-style cards jump to the library with that category selected.
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () {
      var c = a.getAttribute("data-cat");
      if (cats.indexOf(c) > -1) { cur = c; q = ""; input.value = ""; } else { cur = "All"; q = c.toLowerCase(); input.value = c; }
      drawChips(); render();
    });
  });

  setCats(); drawChips(); render(); stats();

  fetch("/prompts-extra.json?v=6").then(function (r) { return r.json(); }).then(function (d) {
    if (Array.isArray(d)) { EX = d.filter(function (x) { return x && x.title && x.text && x.category && x.published !== false; }).map(norm); rebuild(); }
  }).catch(function () {});

  fetch("/api/prompts").then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !Array.isArray(d.prompts) || !d.prompts.length) return;
    var defaults = BASE.slice();
    BASE = d.prompts.map(function (remote) {
      var item = norm(remote);
      var fallback = defaults.find(function (p) { return p.title.toLowerCase() === item.title.toLowerCase(); });
      if (!fallback) return item;
      return Object.assign({}, fallback, item, {
        image: item.image || fallback.image,
        imageAlt: item.imageAlt || fallback.imageAlt,
        imageSpriteIndex: Number.isInteger(item.imageSpriteIndex) ? item.imageSpriteIndex : fallback.imageSpriteIndex,
        layout: item.layout || fallback.layout,
        summary: item.summary || fallback.summary,
        exampleImages: item.exampleImages.length ? item.exampleImages : fallback.exampleImages
      });
    });
    rebuild();
  }).catch(function () {});
})();
