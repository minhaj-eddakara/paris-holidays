const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
dayjs.extend(utc);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses a YYYY-MM-DD string (or Date) into a UTC midnight Date suitable for MySQL DATE columns.
 */
function parseISODate(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const str = value.toISOString().slice(0, 10);
    return new Date(`${str}T00:00:00.000Z`);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().slice(0, 10);
    if (!DATE_RE.test(trimmed)) return null;
    const d = dayjs.utc(trimmed, 'YYYY-MM-DD', true);
    if (!d.isValid() || d.format('YYYY-MM-DD') !== trimmed) return null;
    return new Date(`${trimmed}T00:00:00.000Z`);
  }
  return null;
}

function formatISODate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : parseISODate(value);
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function formatDisplayDate(value) {
  const iso = formatISODate(value);
  if (!iso) return '';
  return dayjs.utc(iso).format('DD MMM YYYY');
}

function todayISODate() {
  // IST (+05:30) business date for Kerala, India
  const istMs = Date.now() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

/**
 * Checks whether two inclusive date ranges [aStart, aEnd] and [bStart, bEnd] overlap.
 */
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  const s1 = formatISODate(aStart);
  const e1 = formatISODate(aEnd);
  const s2 = formatISODate(bStart);
  const e2 = formatISODate(bEnd);
  if (!s1 || !e1 || !s2 || !e2) return false;
  return s1 <= e2 && e1 >= s2;
}

/**
 * Expands an inclusive [startDate, endDate] range into an array of YYYY-MM-DD strings.
 */
function expandDateRange(startDate, endDate, maxDays = 186) {
  const startIso = formatISODate(startDate);
  const endIso = formatISODate(endDate);
  if (!startIso || !endIso || startIso > endIso) return [];
  const dates = [];
  let cursor = dayjs.utc(startIso);
  const end = dayjs.utc(endIso);
  let count = 0;
  while ((cursor.isBefore(end) || cursor.isSame(end, 'day')) && count < maxDays) {
    dates.push(cursor.format('YYYY-MM-DD'));
    cursor = cursor.add(1, 'day');
    count += 1;
  }
  return dates;
}

function monthBounds(year, month1Indexed) {
  const first = dayjs.utc(`${year}-${String(month1Indexed).padStart(2, '0')}-01`);
  const last = first.endOf('month');
  return {
    startDate: new Date(`${first.format('YYYY-MM-DD')}T00:00:00.000Z`),
    endDate: new Date(`${last.format('YYYY-MM-DD')}T00:00:00.000Z`),
    startIso: first.format('YYYY-MM-DD'),
    endIso: last.format('YYYY-MM-DD'),
  };
}

module.exports = {
  DATE_RE,
  parseISODate,
  formatISODate,
  formatDisplayDate,
  todayISODate,
  rangesOverlap,
  expandDateRange,
  monthBounds,
};
