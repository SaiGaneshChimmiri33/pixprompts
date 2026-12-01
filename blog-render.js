// Turns the simple post format written in the admin into safe HTML.
// Everything is escaped first, so a post can never inject scripts.
//
// Format you type in the admin:
//   ## Big heading          ### Small heading
//   Blank line = new paragraph
//   - bullet item           1. numbered item
//   **bold**   *italic*   [link text](https://example.com)
//   ![describe the image](/api/img/xxxx.jpg)   (on its own line)
//   > a quote

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Only normal web links or links on this site. Blocks javascript: and similar.
const safeUrl = (u) => (/^(https?:\/\/|\/(?!\/))[^\s"'<>*]*$/.test(u) ? u : "");

export const slugify = (t) =>
  String(t || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

const inline = (text) =>
  esc(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
      const u = safeUrl(url.replace(/&amp;/g, "&"));
      if (!u) return label;
      const ext = /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "";
      return `<a href="${esc(u)}"${ext}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");

export function renderBody(src) {
  const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let para = [];
  let list = null; // { tag: "ul" | "ol", items: [] }
  let quote = [];

  const flushPara = () => {
    if (para.length) out.push("<p>" + inline(para.join(" ")) + "</p>");
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<${list.tag}>` + list.items.map((i) => "<li>" + inline(i) + "</li>").join("") + `</${list.tag}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) out.push("<blockquote><p>" + inline(quote.join(" ")) + "</p></blockquote>");
    quote = [];
  };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };

  for (const raw of lines) {
    const line = raw.trim();
    let m;
    if (!line) { flushAll(); continue; }

    if ((m = /^(#{2,3})\s+(.+)$/.exec(line))) {
      flushAll();
      const tag = m[1].length === 2 ? "h2" : "h3";
      out.push(`<${tag}>${inline(m[2])}</${tag}>`);
    } else if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line))) {
      flushAll();
      const u = safeUrl(m[2]);
      if (u) out.push(`<figure><img src="${esc(u)}" alt="${esc(m[1])}" loading="lazy"></figure>`);
    } else if ((m = /^[-*]\s+(.+)$/.exec(line))) {
      flushPara(); flushQuote();
      if (!list || list.tag !== "ul") { flushList(); list = { tag: "ul", items: [] }; }
      list.items.push(m[1]);
    } else if ((m = /^\d+[.)]\s+(.+)$/.exec(line))) {
      flushPara(); flushQuote();
      if (!list || list.tag !== "ol") { flushList(); list = { tag: "ol", items: [] }; }
      list.items.push(m[1]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara(); flushList();
      quote.push(m[1]);
    } else {
      flushList(); flushQuote();
      para.push(line);
    }
  }
  flushAll();
  return out.join("\n");
}
