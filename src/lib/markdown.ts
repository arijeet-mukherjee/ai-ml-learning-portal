/**
 * A small Markdown renderer for notebook cells.
 *
 * Deliberately not a general-purpose parser: it covers exactly what the course
 * notebooks use — headings, emphasis, inline and fenced code, links, images,
 * lists, tables, blockquotes and `$math$` — and nothing else.
 *
 * Safety: the source is escaped FIRST, so nothing in a notebook can inject
 * markup. A short whitelist of simple tags is then restored, because several
 * lecture cells are written with raw <ol>/<li>/<strong> instead of Markdown.
 */

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Tags a lecture cell may legitimately contain. Attributes are always dropped. */
const ALLOWED = [
  "b",
  "strong",
  "i",
  "em",
  "u",
  "code",
  "br",
  "sub",
  "sup",
  "ul",
  "ol",
  "li",
  "p",
  "small",
  "details",
  "summary",
  "hr",
];

function restoreAllowedTags(s: string): string {
  for (const tag of ALLOWED) {
    s = s
      .replace(
        new RegExp(`&lt;${tag}(?:\\s(?:(?!&gt;)[\\s\\S])*?)?&gt;`, "gi"),
        `<${tag}>`,
      )
      .replace(new RegExp(`&lt;/${tag}&gt;`, "gi"), `</${tag}>`);
  }
  // <font color="red"> is used for the professor's "ignore this cell" notes.
  s = s
    .replace(/&lt;font(?:\s(?:(?!&gt;)[\s\S])*?)?&gt;/gi, "<em>")
    .replace(/&lt;\/font&gt;/gi, "</em>");
  // Non-breaking-space entities are used for the ASCII network diagrams.
  s = s.replace(/&amp;(nbsp|emsp);/gi, "&$1;");
  return s;
}

/** Inline-level markup, applied to already-escaped text. */
function inline(s: string, resolveSrc: (src: string) => string): string {
  return (
    s
      // `code` first, so nothing inside it is re-interpreted
      .replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`)
      // images before links — same bracket shape
      .replace(
        /!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g,
        (_, alt, src) =>
          `<img src="${resolveSrc(src)}" alt="${alt}" loading="lazy" />`,
      )
      .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_, label, href) =>
        /^(https?:|#|\/)/.test(href)
          ? `<a href="${href}" target="_blank" rel="noreferrer noopener">${label}</a>`
          : label,
      )
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      // $math$ — rendered as monospace rather than typeset; the formulas in
      // these notebooks are short enough to read that way.
      .replace(
        /\$\$([\s\S]+?)\$\$/g,
        '<span class="nb-math nb-math-block">$1</span>',
      )
      .replace(/\$([^$\n]+)\$/g, '<span class="nb-math">$1</span>')
  );
}

/**
 * Render one markdown cell to HTML.
 * `resolveSrc` maps a notebook-relative image path to a servable URL.
 */
export function renderMarkdown(
  source: string,
  resolveSrc: (src: string) => string = (s) => s,
): string {
  const lines = escapeHtml(source).split("\n");
  const out: string[] = [];
  let i = 0;

  const flushParagraph = (buf: string[]) => {
    if (!buf.length) return;
    const body = inline(buf.join(" "), resolveSrc);
    // A cell written as raw <ol>/<ul>/<p> must not be wrapped in another <p>.
    const blockish = /^\s*<(ol|ul|p|details|table|blockquote|hr)\b/i.test(
      restoreAllowedTags(body),
    );
    out.push(blockish ? body : `<p>${body}</p>`);
    buf.length = 0;
  };

  const para: string[] = [];

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    const fence = /^\s*```(\w*)\s*$/.exec(line);
    if (fence) {
      flushParagraph(para);
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i]))
        body.push(lines[i++]);
      i++;
      out.push(`<pre class="nb-pre"><code>${body.join("\n")}</code></pre>`);
      continue;
    }

    // heading
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flushParagraph(para);
      const level = Math.min(6, h[1].length + 2); // a cell's h1 is a page-level h3
      out.push(`<h${level}>${inline(h[2], resolveSrc)}</h${level}>`);
      i++;
      continue;
    }

    // table — a header row followed by a |---|---| separator
    if (
      /^\s*\|/.test(line) &&
      /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? "")
    ) {
      flushParagraph(para);
      const cells = (row: string) =>
        row
          .trim()
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i]))
        rows.push(cells(lines[i++]));
      out.push(
        `<table class="nb-table"><thead><tr>${head
          .map((c) => `<th>${inline(c, resolveSrc)}</th>`)
          .join("")}</tr></thead><tbody>${rows
          .map(
            (r) =>
              `<tr>${r.map((c) => `<td>${inline(c, resolveSrc)}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody></table>`,
      );
      continue;
    }

    // lists
    const li = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (li) {
      flushParagraph(para);
      const ordered = /\d/.test(li[1]);
      const items: string[] = [];
      while (i < lines.length) {
        const m = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]);
        if (!m) break;
        items.push(m[2]);
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(
        `<${tag}>${items.map((t) => `<li>${inline(t, resolveSrc)}</li>`).join("")}</${tag}>`,
      );
      continue;
    }

    // blockquote
    if (/^\s*&gt;\s?/.test(line)) {
      flushParagraph(para);
      const body: string[] = [];
      while (i < lines.length && /^\s*&gt;\s?/.test(lines[i])) {
        body.push(lines[i].replace(/^\s*&gt;\s?/, ""));
        i++;
      }
      out.push(
        `<blockquote>${inline(body.join(" "), resolveSrc)}</blockquote>`,
      );
      continue;
    }

    if (!line.trim()) {
      flushParagraph(para);
      i++;
      continue;
    }

    para.push(line);
    i++;
  }
  flushParagraph(para);

  return restoreAllowedTags(out.join("\n"));
}
