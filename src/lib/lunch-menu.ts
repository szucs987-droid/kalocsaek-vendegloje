export type Dish = { name: string; photo: string };
export type MainDish = Dish & { priceMain: number | null; priceFull: number | null };
export type LunchDay = { soup: Dish; mains: MainDish[] };
export type LunchWeek = LunchDay[];

export const weekdayNames = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
export const wholeFt = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 0 });
const budapestDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest', dateStyle: 'short' });
const calendarDate = new Intl.DateTimeFormat('hu-HU', { timeZone: 'UTC', month: 'long', day: 'numeric' });

export function todayInBudapest(now = new Date()) {
  return budapestDate.format(now);
}

export function isCalendarDate(value: string) {
  const date = new Date(value + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(date.getTime())
    && date.toISOString().slice(0, 10) === value;
}

export function shiftDate(value: string, days: number) {
  const date = new Date(value + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekdayIndex(value: string) {
  return (new Date(value + 'T00:00:00Z').getUTCDay() + 6) % 7;
}

export function mondayOf(value: string) {
  return shiftDate(value, -weekdayIndex(value));
}

export function formatMenuDate(value: string) {
  return calendarDate.format(new Date(value + 'T00:00:00Z'));
}

export function formatMenuWeek(weekStart: string) {
  return formatMenuDate(weekStart) + ' – ' + formatMenuDate(shiftDate(weekStart, 6));
}

export function hasDay(day: LunchDay) {
  return Boolean(day.soup.name && day.mains.length === 3 && day.mains.every(main =>
    main.name && main.priceMain !== null && main.priceFull !== null
  ));
}

export function facebookText(week: LunchWeek, weekStart: string, dayIndex?: number) {
  const days = week.flatMap((day, index) => {
    if (!hasDay(day) || (dayIndex !== undefined && dayIndex !== index)) return [];
    const heading = weekdayNames[index] + ' · ' + formatMenuDate(shiftDate(weekStart, index));
    const mains = day.mains.map(main => {
      const prices = wholeFt.format(main.priceMain!) + ' Ft önállóan, ' + wholeFt.format(main.priceFull!) + ' Ft levessel';
      return '• ' + main.name + ' – ' + prices;
    });
    return [[heading, 'Leves: ' + day.soup.name, ...mains].join('\n')];
  });
  return [
    dayIndex === undefined ? 'Heti menü – ' + formatMenuWeek(weekStart) : 'Napi menü',
    ...days,
    'Rendelés telefonon: +36 70 772 0291',
    'https://kalocsaekvendegloje.hu/#ajanlat',
  ].join('\n\n');
}
