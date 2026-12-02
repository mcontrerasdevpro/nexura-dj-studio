// Conversor mínimo de Markdown a HTML para el manual (sin dependencias).
// Admite: títulos #..####, párrafos, **negrita**, *cursiva*, `código`, <kbd>…</kbd>, [enlaces](url),
// listas con - o 1. (un nivel de anidado con 2 o más espacios), tablas con |, > notas, --- y
// imágenes solas en su línea ![pie](img/x.jpg) o ![pie](img/x.jpg){ancho=60%} → <figure> con pie.
'use strict';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s)
    .replace(/&lt;kbd&gt;(.*?)&lt;\/kbd&gt;/g, '<kbd>$1</kbd>')
    .replace(/&lt;br&gt;/g, '<br>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function table(lines) {
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const head = cells(lines[0]);
  const align = cells(lines[1]).map(c => (/^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : ''));
  const td = (tag, c, i) => `<${tag}${align[i] ? ` style="text-align:${align[i]}"` : ''}>${inline(c)}</${tag}>`;
  return `<table><thead><tr>${head.map((c, i) => td('th', c, i)).join('')}</tr></thead><tbody>${
    lines.slice(2).map(l => `<tr>${cells(l).map((c, i) => td('td', c, i)).join('')}</tr>`).join('')}</tbody></table>`;
}

function list(lines) {
  // lines: [{ indent, ordered, text }]
  let html = '';
  const stack = [];
  for (const it of lines) {
    const lvl = it.indent >= 2 ? 1 : 0;
    while (stack.length > lvl + 1) { html += `</li></${stack.pop()}>`; }
    if (stack.length === lvl) { const tag = it.ordered ? 'ol' : 'ul'; stack.push(tag); html += `<${tag}><li>`; }
    else html += '</li><li>';
    html += inline(it.text);
  }
  while (stack.length) html += `</li></${stack.pop()}>`;
  return html;
}

/** Convierte Markdown a HTML. Devuelve { html, headings: [{ level, text, id }] }. */
function markdown(src, { idPrefix = '' } = {}) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const headings = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) {
      const level = m[1].length, text = m[2].trim(), id = idPrefix + slug(text);
      headings.push({ level, text, id });
      out.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      i++; continue;
    }
    if (/^-{3,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)(\{ancho=([\d.]+%)\})?\s*$/.exec(l))) {
      const w = m[4] ? ` style="width:${m[4]}"` : '';
      out.push(`<figure><img src="${esc(m[2])}" alt="${esc(m[1])}"${w}>${m[1] ? `<figcaption>${inline(m[1])}</figcaption>` : ''}</figure>`);
      i++; continue;
    }
    if (/^\s*\|/.test(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const t = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) t.push(lines[i++]);
      out.push(table(t)); continue;
    }
    if (/^>\s?/.test(l)) {
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<aside class="nota">${markdown(q.join('\n')).html}</aside>`); continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const items = [];
      while (i < lines.length && lines[i].trim()) {
        const mm = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
        if (mm) items.push({ indent: mm[1].length, ordered: /\d/.test(mm[2]), text: mm[3] });
        else if (items.length) items[items.length - 1].text += ' ' + lines[i].trim();
        i++;
      }
      out.push(list(items)); continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|\s*\||!\[|\s*([-*]|\d+\.)\s+|-{3,}\s*$)/.test(lines[i])) p.push(lines[i++].trim());
    if (!p.length) { p.push(lines[i++].trim()); }
    out.push(`<p>${inline(p.join(' '))}</p>`);
  }
  return { html: out.join('\n'), headings };
}

module.exports = { markdown, inline, slug, esc };
