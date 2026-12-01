import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// I read the Russian tree only: ru and uk mirror each other (pnpm check:i18n enforces it),
// and Starlight resolves a slug to the page of the current locale by itself.
const docsRoot = fileURLToPath(new URL('./content/docs/ru/', import.meta.url));

type Slug = { slug: string };

// Lessons of `dir` whose leading number is within [from, to], sorted by file name.
export function lessons(dir: string, from = 0, to = Infinity): Slug[] {
  const path = docsRoot + dir;
  if (!existsSync(path)) return [];
  return readdirSync(path)
    .filter((f) => /^\d+-.*\.mdx?$/.test(f))
    .filter((f) => {
      const n = Number.parseInt(f, 10);
      return n >= from && n <= to;
    })
    .sort()
    .map((f) => ({ slug: `${dir}/${f.replace(/\.mdx?$/, '')}` }));
}

// The section overview page, once the section has one.
function overview(dir: string) {
  return existsSync(`${docsRoot}${dir}/index.mdx`)
    ? [{ slug: dir, label: 'Обзор', translations: { uk: 'Огляд' } }]
    : [];
}

type Sub = { label: string; uk: string; dir: string; from?: number; to?: number };

function subgroup({ label, uk, dir, from, to }: Sub, collapsed = true) {
  return { label, translations: { uk }, collapsed, items: lessons(dir, from, to) };
}

// A group with no pages yet is dropped, so the menu has no empty headings.
function nonEmpty<T extends { items: unknown[] }>(groups: T[]): T[] {
  return groups.filter((g) => g.items.length > 0);
}

export function buildSidebar() {
  const basics = {
    label: 'AI для каждого',
    translations: { uk: 'ШІ для кожного' },
    items: [
      ...overview('basics'),
      ...nonEmpty([
        subgroup({ label: 'Понять', uk: 'Зрозуміти', dir: 'basics', from: 1, to: 4 }),
        subgroup({ label: 'Пользоваться', uk: 'Користуватися', dir: 'basics', from: 5, to: 8 }),
        subgroup({ label: 'Агенты', uk: 'Агенти', dir: 'basics', from: 9 }),
      ]),
    ],
  };

  const practiceSubs = nonEmpty([
    subgroup({ label: 'Первый проект', uk: 'Перший проєкт', dir: 'practice', from: 1, to: 7 }),
    subgroup({ label: 'Настройка под себя', uk: 'Налаштування під себе', dir: 'practice', from: 8, to: 11 }),
    subgroup({ label: 'Несколько агентов', uk: 'Кілька агентів', dir: 'practice', from: 12, to: 13 }),
    subgroup({ label: 'API', uk: 'API', dir: 'practice', from: 14 }),
  ]);
  const practice = {
    label: 'Агенты на практике',
    translations: { uk: 'Агенти на практиці' },
    collapsed: true,
    items: practiceSubs.length > 0 ? [...overview('practice'), ...practiceSubs] : [],
  };

  const flat = (label: string, uk: string, dir: string) => ({
    label,
    translations: { uk },
    collapsed: true,
    items: lessons(dir).length > 0 ? [...overview(dir), ...lessons(dir)] : [],
  });

  return [
    { label: 'С чего начать', translations: { uk: 'З чого почати' }, items: [{ autogenerate: { directory: 'start' } }] },
    basics,
    ...nonEmpty([
      practice,
      flat('Почему это не сработало?', 'Чому це не спрацювало?', 'why-failed'),
      flat('Сквозные проекты', 'Наскрізні проєкти', 'projects'),
    ]),
    { label: 'Agent Labs', translations: { uk: 'Agent Labs' }, collapsed: true, items: [{ autogenerate: { directory: 'labs' } }] },
    { label: 'Справочник', translations: { uk: 'Довідник' }, collapsed: true, items: [{ autogenerate: { directory: 'reference' } }] },
  ];
}
