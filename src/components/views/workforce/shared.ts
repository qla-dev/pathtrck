import type { Language } from '../../../types';
import { flatpickrI18n, ui } from '../../../i18n';
import { formatDate } from '../../../lib/dates';

export type WorkforceProps = { lang: Language };
export type Employee = { id: string | number; name: string };
export type Vehicle = { id: string | number; plate: string };
export type PeopleProps = WorkforceProps & { employees?: readonly Employee[] };
export type Copy = (key: string, fallback: string) => string;

export const workforceCopy = (lang: Language, module: string): Copy =>
  (key, fallback) => ui(lang, `workforce.${key.startsWith('common.') ? key : `${module}.${key}`}`, fallback);

export const parseDay = (day: string) => new Date(`${day}T12:00:00`);
export const dayKey = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');

export function addDays(day: string, offset: number) {
  const date = parseDay(day);
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}

export function monday(day: string) {
  return addDays(day, -((parseDay(day).getDay() + 6) % 7));
}

export const monthKey = (year: number, month: number) => dayKey(new Date(year, month, 1)).slice(0, 7);
export const moveMonth = (month: string, offset: number) => {
  const date = parseDay(`${month}-01`);
  return monthKey(date.getFullYear(), date.getMonth() + offset);
};

export const formatDay = (lang: Language, day: string) => day
  ? formatDate(parseDay(day), lang)
  : '—';

export const formatMonth = (lang: Language, month: string) => {
  const date = parseDay(`${month}-01`);
  const name = flatpickrI18n(lang).months.longhand[date.getMonth()];
  return name ? `${name} ${date.getFullYear()}` : '—';
};

export const formatWeekday = (lang: Language, day: string) =>
  flatpickrI18n(lang).weekdays.shorthand[parseDay(day).getDay()] ?? '—';

export const numberText = (lang: Language, value: number) =>
  new Intl.NumberFormat(lang ?? 'en', { maximumFractionDigits: 2 }).format(value);

export const durationText = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

export const employeeName = (employees: readonly Employee[], id: string) =>
  employees.find(employee => String(employee.id) === id)?.name ?? id;

