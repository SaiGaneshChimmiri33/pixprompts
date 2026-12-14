// Prompt library: search, filter, copy. Starts from the prompts baked into the
// page (#seed), then swaps in the live list from /api/prompts when it exists.
(function () {
  var SUF = " Keep my face, features and the photo's original details unchanged. Aim for a natural, recognisable result; AI tools may still change some details.";
  var IC = { "Portraits": "✨", "Vintage": "📷", "Festival": "🪔", "Cinematic": "🎬", "Professional": "💼", "3D & toy": "🧸", "Art styles": "🎨", "Couples": "💞", "Quick fixes": "⚡", "IPL Teams": "🏏", "Political Parties": "🗳️", "Andhra Pradesh Parties": "🗳️", "Cricket Moments": "🏆", "Male Models": "👨", "Female Models": "👩", "Couple Prompts": "💞" };
  var grid = document.getElementById("grid"), chips = document.getElementById("chips"), count = document.getElementById("count");
  var input = document.getElementById("q"), keep = document.getElementById("keepface");
  if (!grid) return;

  var P = [], cats = ["All"], cur = "All", q = "";
  function norm(x) { return { title: x.title, category: x.category, tools: x.tools || "All tools", colors: x.colors || ["#FFB6C9", "#8EC5FF"], text: x.text, image: x.image || "" }; }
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
  function withExtra(list) { var seen = {}; list.forEach(function (p) { seen[p.title.toLowerCase()] = 1; }); return list.concat(EX.filter(function (p) { return !seen[p.title.toLowerCase()]; })); }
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
    var src = p.image || "/img/" + slug(p.title) + ".jpg";
    return '<article class="pcard"><div class="sw" style="--c1:' + p.colors[0] + ";--c2:" + p.colors[1] + '"><img class="pi" src="' + esc(src) + '" alt="Sample result for ' + esc(p.title) + '" loading="lazy" onerror="this.remove()"><span class="tag">' + esc(p.category) + "</span><i aria-hidden=\"true\">" + (IC[p.category] || "🎨") + "</i></div>" +
      '<div class="pb"><h3>' + esc(p.title) + '</h3><p class="ptxt">' + esc(p.text) + "</p>" +
      '<div class="prow"><span class="tools">' + esc(p.tools) + "</span>" + (chatOk(p.tools) ? '<a class="open" href="#" data-i="' + i + '">Open in ChatGPT</a>' : "") + "</div>" +
      '<button type="button" class="copy" data-i="' + i + '">Copy prompt</button></div></article>';
  }
  function render() {
    var list = P.map(function (p, i) { return [p, i]; }).filter(function (x) {
      var p = x[0], t = (p.title + " " + p.category + " " + p.tools + " " + p.text).toLowerCase();
      return (cur === "All" || p.category === cur) && (!q || t.indexOf(q) > -1);
    });
    note.textContent = NOTES[cur] || ""; note.hidden = !NOTES[cur];
    count.textContent = list.length + (list.length === 1 ? " prompt" : " prompts");
    grid.innerHTML = list.length ? list.map(function (x) { return card(x[0], x[1]); }).join("") :
      '<div class="empty">No prompts match that search. Try a shorter word or pick another category.</div>';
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

  grid.addEventListener("click", function (e) {
    var open = e.target.closest(".open");
    if (open) {
      e.preventDefault();
      var item = P[+open.dataset.i];
      if (item) window.open("https://chatgpt.com/?q=" + encodeURIComponent(item.text + (keep.checked ? SUF : "")), "_blank", "noopener");
      return;
    }
    var b = e.target.closest(".copy"); if (!b) return;
    copyText(P[+b.dataset.i].text + (keep.checked ? SUF : "")).then(function () {
      b.textContent = "Copied ✓"; b.classList.add("ok"); toast();
      setTimeout(function () { b.textContent = "Copy prompt"; b.classList.remove("ok"); }, 1600);
    }).catch(function () { b.textContent = "Press and hold to copy"; });
  });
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

  fetch("/prompts-extra.json").then(function (r) { return r.json(); }).then(function (d) {
    if (Array.isArray(d)) { EX = d.filter(function (x) { return x && x.title && x.text && x.category && x.published !== false; }).map(norm); rebuild(); }
  }).catch(function () {});

  fetch("/api/prompts").then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !Array.isArray(d.prompts) || !d.prompts.length) return;
    BASE = d.prompts.map(norm); rebuild();
  }).catch(function () {});
})();
