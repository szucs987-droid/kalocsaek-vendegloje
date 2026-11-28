export const prerender = false;

import type { APIContext } from 'astro';
import { cfEnv } from '../../lib/env';

const unavailable = 'Most nem tudjuk fogadni az ajánlatkérést. Kérjük, próbálja újra, vagy hívjon minket: +36 70 772 0291.';
const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export async function POST({ request }: APIContext) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return json({ error: 'Az ajánlatkérés adatai nem olvashatók.' }, 400);
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return json({ error: 'Az ajánlatkérés adatai nem olvashatók.' }, 400);
  }

  const body = input as Record<string, unknown>;
  const value = (name: string) => typeof body[name] === 'string' ? body[name].trim() : '';
  const name = value('name');
  const phone = value('phone');
  const email = value('email');
  const eventType = value('event_type');
  const startsAt = value('starts_at');
  const endsAt = value('ends_at');
  const details = value('details');
  const headcount = body.headcount ?? null;

  if (!name || !phone || !eventType) {
    return json({ error: 'Kérjük, adja meg a nevét, telefonszámát és a rendezvény típusát.' }, 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Kérjük, adjon meg érvényes e-mail-címet.' }, 400);
  }
  if (headcount !== null && (typeof headcount !== 'number' || !Number.isInteger(headcount) || headcount < 1 || headcount > 500)) {
    return json({ error: 'A létszám 1 és 500 közötti egész szám lehet.' }, 400);
  }
  if ([startsAt, endsAt].some(date => date && !isLocalDateTime(date)) || (startsAt && endsAt && endsAt <= startsAt)) {
    return json({ error: 'Kérjük, ellenőrizze a rendezvény időpontjait. A befejezés legyen a kezdés után.' }, 400);
  }

  const db = cfEnv.DB;
  if (!db) {
    console.error('[inquiries] Missing DB binding');
    return json({ error: unavailable }, 503);
  }

  try {
    const result = await db.prepare(
      'INSERT INTO event_inquiries (name, phone, email, event_type, headcount, starts_at, ends_at, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(name, phone, email || null, eventType, headcount, startsAt || null, endsAt || null, details || null).run();

    const id = result.meta.last_row_id;
    if (!result.success || result.meta.changes !== 1 || !Number.isSafeInteger(id) || id <= 0) {
      console.error('[inquiries] Insert did not confirm a saved row');
      return json({ error: unavailable }, 503);
    }
    return json({ ok: true, id }, 201);
  } catch (error) {
    console.error('[inquiries] Insert failed', error);
    return json({ error: unavailable }, 503);
  }
}

function isLocalDateTime(value: string) {
  if (!dateTime.test(value)) return false;
  const date = new Date(value + 'Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value;
}

function json(body: unknown, status: number) {
  return Response.json(body, { status });
}
