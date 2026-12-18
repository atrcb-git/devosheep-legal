// Renders src/*.md (copies of the app's WakeVoW/Resources/Legal files) into docs/<name>.html.
// shortcut: handles only the Markdown these files use (headings, paragraphs, flat lists, quotes, bold, italic, links).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');

export function render(md) {
  const out = [];
  let para = [], list = null, quote = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`), (para = []);
    if (list) out.push(`<ul>${list.map(i => `<li>${inline(i)}</li>`).join('')}</ul>`), (list = null);
    if (quote.length) out.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`), (quote = []);
  };
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,3}) (.*)/);
    if (h) { flush(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); }
    else if (/^- /.test(line)) { if (para.length || quote.length) flush(); (list ??= []).push(line.slice(2)); }
    else if (/^> ?/.test(line)) { if (para.length || list) flush(); quote.push(line.replace(/^> ?/, '')); }
    else if (!line.trim()) flush();
    else if (list) list[list.length - 1] += ' ' + line.trim();
    else para.push(line.trim());
  }
  flush();
  return out.join('\n');
}

const page = (title, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Devosheep</title>
<meta name="theme-color" content="#2A2362">
<link rel="icon" href="img/favicon.png">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="doc-top"><div class="wrap"><nav class="nav" aria-label="Main">
<a class="brand" href="./"><img src="img/icon-180.png" alt="" width="36" height="36">Devosheep</a>
<a class="btn btn-sun" href="https://testflight.apple.com/join/34c2REZY">Join the beta</a>
</nav></div></header>
<main class="doc">
${body}
</main>
<footer class="doc-foot"><a href="./">Home</a><a href="support">Help &amp; support</a><a href="privacy">Privacy Policy</a><a href="terms">Terms of Use</a><a href="fonts">Fonts</a><span>© 2026 Atreo Jae Cabalu</span></footer>
</body>
</html>
`;

// Self-check of the converter on the shapes the files use.
const t = render('# A\n\n> **Note** x\n\n- one [l](u)\n- *two*\n\npara\nmore');
console.assert(t === '<h1>A</h1>\n<blockquote><p><strong>Note</strong> x</p></blockquote>\n<ul><li>one <a href="u">l</a></li><li><em>two</em></li></ul>\n<p>para more</p>', t);

for (const f of readdirSync('src').filter(f => f.endsWith('.md'))) {
  const md = readFileSync(`src/${f}`, 'utf8');
  const title = md.match(/^# (.*)/m)?.[1] ?? f;
  writeFileSync(`docs/${f.replace(/\.md$/, '.html')}`, page(title, render(md)));
  console.log('built', f);
}
