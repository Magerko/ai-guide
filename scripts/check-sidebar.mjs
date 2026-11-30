// Every page of src/content/docs/<lang> must be a link in the menu of the built site (run after the build).
// `node scripts/check-sidebar.mjs --tree ru/basics/04-asking-and-context` prints the menu of one built page.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const docs = join(root, 'src/content/docs');
const dist = join(root, 'dist');
// Same normalisation as in astro.config.mjs: the deploy build lives under /ai-guide.
const rawBase = process.env.BASE_PATH || '/';
const base = rawBase === '/' ? '' : '/' + rawBase.replace(/^\/+|\/+$/g, '');
const LANGS = ['ru', 'uk'];
// The home page is a splash page without a menu on purpose.
const EXCLUDED = new Set(['index']);

const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : /\.mdx?$/.test(e.name) ? [join(d, e.name)] : [],
  );

const menuOf = (html) => {
  const start = html.indexOf('class="sidebar-content');
  const end = html.indexOf('</sl-sidebar-state-persist>', start);
  return html.slice(start, end === -1 ? undefined : end);
};

if (process.argv[2] === '--tree') {
  const page = process.argv[3];
  const menu = menuOf(readFileSync(join(dist, page, 'index.html'), 'utf8'));
  let depth = 0;
  for (const m of menu.matchAll(/<details( open)?|<\/details>|<span class="large"[^>]*>([^<]*)|<a href="([^"]*)"[^>]*(aria-current="page")?[^>]*><span[^>]*>([^<]*)/g)) {
    if (m[0].startsWith('<details')) depth++;
    else if (m[0] === '</details>') depth--;
    else if (m[2] !== undefined) console.log(`${'  '.repeat(depth - 1)}[${/open/.test(menu.slice(m.index - 600, m.index).split('<details').pop()) ? '-' : '+'}] ${m[2]}`);
    else console.log(`${'  '.repeat(depth)}${m[3]}  ${m[5]}`);
  }
  process.exit(0);
}

const errors = [];
for (const lang of LANGS) {
  const pages = walk(join(docs, lang)).map((f) =>
    relative(join(docs, lang), f).replaceAll('\\', '/').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, ''),
  );
  const probe = join(dist, lang, 'start/index.html');
  if (!existsSync(probe)) {
    errors.push(`${probe}: нет собранной страницы, сначала astro build`);
    continue;
  }
  const hrefs = new Set([...menuOf(readFileSync(probe, 'utf8')).matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]));
  for (const p of pages) {
    if (EXCLUDED.has(p) || p === '') continue;
    const url = `${base}/${lang}/${p}/`;
    if (!hrefs.has(url)) errors.push(`${lang}: страницы нет в меню: ${url}`);
  }
  console.log(`${lang}: страниц ${pages.length}, ссылок в меню ${hrefs.size}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('check:sidebar — ok');
