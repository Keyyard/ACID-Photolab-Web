// Builds the static home page for every locale in landing/locales/*.json.
// Plain Node, no dependencies. Run by `npm run dev` and `npm run build`.
//
//   home.template.html + locales/<code>.json  ->  index.html (en) and <code>/index.html
//
// Also rewrites public/sitemap.xml and the language list in the footer of the legal pages.
// Missing keys fall back to the English string. Every value is HTML-escaped.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE = 'https://acidphotolab.keyyard.xyz';   // the one place the base URL lives
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const OG_LOCALE = { en: 'en_US', vi: 'vi_VN', de: 'de_DE', es: 'es_ES', fr: 'fr_FR', it: 'it_IT', pt: 'pt_PT', nl: 'nl_NL', pl: 'pl_PL' };
const ORDER = ['en', 'vi', 'de', 'es', 'fr', 'it', 'pt', 'nl', 'pl'];   // switcher order; new codes go after these
const LEGAL = ['privacy', 'terms', 'support'];

export function localeCodes() {
  const found = readdirSync(join(ROOT, 'locales')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
  const known = ORDER.filter(c => found.includes(c));
  return [...known, ...found.filter(c => !ORDER.includes(c)).sort()];
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const path = code => (code === 'en' ? '/' : `/${code}/`);
const url = code => SITE + path(code);

function build() {
  const codes = localeCodes();
  const template = readFileSync(join(ROOT, 'home.template.html'), 'utf8');
  const en = JSON.parse(readFileSync(join(ROOT, 'locales', 'en.json'), 'utf8'));

  const hreflang = [...codes.map(c => `<link rel="alternate" hreflang="${c}" href="${url(c)}">`),
    `<link rel="alternate" hreflang="x-default" href="${url('en')}">`].join('\n  ');

  const switcher = (current, label) =>
    `<nav class="lang" aria-label="${esc(label)}">` +
    codes.map(c => `<a href="${path(c)}" hreflang="${c}" lang="${c}"${c === current ? ' aria-current="page"' : ''}>${c.toUpperCase()}</a>`).join('') +
    '</nav>';

  for (const code of codes) {
    const dict = { ...en, ...JSON.parse(readFileSync(join(ROOT, 'locales', `${code}.json`), 'utf8')) };
    const raw = {
      lang: code,
      canonical: url(code),
      home: path(code),
      hreflang,
      og_locale: OG_LOCALE[code] || code,
      switcher: switcher(code, dict.lang_label),
      legal_note_html: dict.legal_note ? `<p class="small note">${esc(dict.legal_note)}</p>` : '',
    };
    const out = template.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (k in raw) return raw[k];
      if (k in dict) return esc(dict[k]);
      throw new Error(`template uses unknown key {{${k}}}`);
    });
    const file = code === 'en' ? join(ROOT, 'index.html') : join(ROOT, code, 'index.html');
    if (code !== 'en') mkdirSync(join(ROOT, code), { recursive: true });
    writeFileSync(file, out);
  }

  // sitemap
  const urls = [...codes.map(url), ...LEGAL.map(p => `${SITE}/${p}/`)];
  writeFileSync(join(ROOT, 'public', 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n') + `\n</urlset>\n`);

  // language list in the legal pages' footer (between the markers)
  const list = `<nav class="lang" aria-label="Language">` +
    codes.map(c => `<a href="${path(c)}" hreflang="${c}" lang="${c}">${c.toUpperCase()}</a>`).join('') + '</nav>';
  for (const p of LEGAL) {
    const f = join(ROOT, p, 'index.html');
    if (!existsSync(f)) continue;
    const html = readFileSync(f, 'utf8');
    const next = html.replace(/<!-- langs:start -->[\s\S]*?<!-- langs:end -->/, `<!-- langs:start -->${list}<!-- langs:end -->`);
    if (next !== html) writeFileSync(f, next);
  }
  console.log(`locales: ${codes.join(' ')}`);
}

build();
