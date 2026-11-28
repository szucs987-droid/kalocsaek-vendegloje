import type { D1Database } from '@cloudflare/workers-types';
import { hasDay, weekdayNames, type Dish, type LunchWeek } from './lunch-menu';

export type WeekRow = {
  week_start: string;
  draft_json: string;
  published_json: string | null;
  revision: number;
  published_at: string | null;
};

export function emptyWeek(): LunchWeek {
  return weekdayNames.map(() => ({
    soup: { name: '', photo: '' },
    mains: Array.from({ length: 3 }, () => ({ name: '', photo: '', priceMain: null, priceFull: null })),
  }));
}

export function readWeekForm(form: FormData) {
  const text = (field: string) => String(form.get(field) ?? '').trim();
  const price = (field: string) => text(field) === '' ? null : Number(text(field));
  const dish = (field: string): Dish => ({ name: text(field + '-name'), photo: text(field + '-photo') });
  const week = weekdayNames.map((_, day) => ({
    soup: dish('soup-' + day),
    mains: [0, 1, 2].map(index => {
      const field = 'main-' + day + '-' + index;
      return { ...dish(field), priceMain: price(field + '-only'), priceFull: price(field + '-full') };
    }),
  }));
  return week;
}

export function validateWeek(week: LunchWeek, publishing = false) {
  for (const [index, day] of week.entries()) {
    const prefix = weekdayNames[index] + ': ';
    const dishes = [day.soup, ...day.mains];
    if (dishes.some(dish => dish.name.length > 120 || (dish.photo && !isPhotoUrl(dish.photo)))) {
      return prefix + 'a fogás neve legfeljebb 120 karakter lehet, a képhez pedig HTTPS-cím szükséges.';
    }
    const prices = day.mains.flatMap(main => [main.priceMain, main.priceFull]);
    if (prices.some(price => price !== null && (!Number.isSafeInteger(price) || price <= 0))) {
      return prefix + 'az ár pozitív egész szám legyen.';
    }
    const hasInput = dishes.some(dish => dish.name || dish.photo) || prices.some(price => price !== null);
    if (publishing && hasInput && !hasDay(day)) {
      return prefix + 'add meg a levest, mindhárom főételt és mindegyik főétel két árát.';
    }
  }
  if (publishing && !week.some(hasDay)) return 'A közzétételhez legalább egy teljes napi menüt adj meg.';
  return '';
}

function isPhotoUrl(value: string) {
  try {
    const url = new URL(value);
    return value.length <= 1000 && url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function getWeek(db: D1Database, weekStart: string) {
  return db.prepare('SELECT * FROM lunch_menu_weeks WHERE week_start = ?').bind(weekStart).first<WeekRow>();
}

export async function getPublishedWeeks(db: D1Database, currentWeek: string, nextWeek: string) {
  const { results } = await db.prepare(
    'SELECT week_start, published_json FROM lunch_menu_weeks WHERE week_start IN (?, ?) AND published_json IS NOT NULL'
  ).bind(currentWeek, nextWeek).all<{ week_start: string; published_json: string }>();
  return new Map(results.map(row => [row.week_start, JSON.parse(row.published_json) as LunchWeek]));
}

export async function saveDraft(db: D1Database, weekStart: string, draft: LunchWeek, revision: number) {
  const serialized = JSON.stringify(draft);
  if (revision === 0) {
    return db.prepare(
      'INSERT INTO lunch_menu_weeks (week_start, draft_json) VALUES (?, ?) ON CONFLICT(week_start) DO NOTHING RETURNING revision'
    ).bind(weekStart, serialized).first<number>('revision');
  }
  return db.prepare(
    'UPDATE lunch_menu_weeks SET draft_json = ?, revision = revision + 1 WHERE week_start = ? AND revision = ? RETURNING revision'
  ).bind(serialized, weekStart, revision).first<number>('revision');
}

export function setPublication(db: D1Database, weekStart: string, revision: number, publish: boolean) {
  return db.prepare(publish
    ? 'UPDATE lunch_menu_weeks SET published_json = draft_json, published_at = datetime(\'now\'), revision = revision + 1 WHERE week_start = ? AND revision = ? RETURNING revision'
    : 'UPDATE lunch_menu_weeks SET published_json = NULL, published_at = NULL, revision = revision + 1 WHERE week_start = ? AND revision = ? RETURNING revision'
  ).bind(weekStart, revision).first<number>('revision');
}
