import { dkey, today } from './dateUtil';

export type DateOrder = 'dmy' | 'mdy';
export type TempUnit = 'auto' | 'celsius' | 'fahrenheit';

export interface BbtRow {
  date: string; // YYYY-MM-DD
  celsius: number;
}

export interface BbtPreview {
  rows: BbtRow[];
  skipped: string[];
  ambiguousDates: boolean;
  unitsSeen: string[];
}

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 20000;

export function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let buf = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          buf += '"';
          i++;
        } else {
          q = false;
        }
      } else {
        buf += c;
      }
    } else if (c === '"') {
      q = true;
    } else if (c === delim) {
      out.push(buf.trim());
      buf = '';
    } else {
      buf += c;
    }
  }
  out.push(buf.trim());
  return out;
}

function detectDelim(header: string): string {
  let best = ',';
  let bestCount = -1;
  for (const d of [',', ';', '\t']) {
    const c = header.split(d).length - 1;
    if (c > bestCount) {
      bestCount = c;
      best = d;
    }
  }
  return best;
}

export function parseNumber(s: string): number | null {
  let t = s.trim().replace(/[°\s]|[CcFf]$/g, '');
  if (!t) return null;
  if (t.includes(',') && !t.includes('.')) t = t.replace(',', '.');
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

const ISO_RE = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/;
const SLASH_RE = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[T\s].*)?$/;

function mkDate(y: number, m: number, d: number): Date | null {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt : null;
}

export function parseImportDate(s: string, order: DateOrder): Date | null {
  const t = s.trim();
  const a = ISO_RE.exec(t);
  if (a) return mkDate(Number(a[1]), Number(a[2]), Number(a[3]));
  const b = SLASH_RE.exec(t);
  if (b) {
    const x = Number(b[1]);
    const y = Number(b[2]);
    const yr = Number(b[3]);
    return order === 'dmy' ? mkDate(yr, y, x) : mkDate(yr, x, y);
  }
  return null;
}

export function detectDateOrder(dates: string[]): { ambiguous: boolean; order: DateOrder } {
  let firstOver12 = false;
  let secondOver12 = false;
  let anySlash = false;
  for (const d of dates) {
    const m = SLASH_RE.exec(d.trim());
    if (!m) continue;
    anySlash = true;
    if (Number(m[1]) > 12) firstOver12 = true;
    if (Number(m[2]) > 12) secondOver12 = true;
  }
  if (!anySlash) return { ambiguous: false, order: 'dmy' };
  if (firstOver12 && !secondOver12) return { ambiguous: false, order: 'dmy' };
  if (secondOver12 && !firstOver12) return { ambiguous: false, order: 'mdy' };
  return { ambiguous: true, order: 'dmy' };
}

export function parseBbtCsv(
  text: string,
  order?: DateOrder,
  unit: TempUnit = 'auto'
): BbtPreview {
  if (text.length > MAX_IMPORT_BYTES) {
    return { rows: [], skipped: ['File is larger than 2 MB.'], ambiguousDates: false, unitsSeen: [] };
  }
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^\uFEFF/, '')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { rows: [], skipped: ['The file is empty.'], ambiguousDates: false, unitsSeen: [] };
  }

  const delim = detectDelim(lines[0]);
  let di = 0;
  let ti = 1;
  let start = 0;
  const first = splitCsvLine(lines[0], delim);
  const looksHeader = first.every(
    (c) => parseNumber(c) === null && !ISO_RE.test(c) && !SLASH_RE.test(c)
  );
  if (looksHeader) {
    start = 1;
    const low = first.map((e) => e.toLowerCase());
    const d = low.findIndex((h) => h.includes('date') || h.includes('day'));
    const t = low.findIndex((h) => h.includes('temp') || h.includes('bbt'));
    if (d >= 0) di = d;
    if (t >= 0) ti = t;
    if (d < 0 && t >= 0) di = t === 0 ? 1 : 0;
  }

  const records: { lineNo: number; fields: string[] }[] = [];
  for (let i = start; i < lines.length && i - start < MAX_IMPORT_ROWS; i++) {
    records.push({ lineNo: i + 1, fields: splitCsvLine(lines[i], delim) });
  }

  const dateStrings = records.map((r) => (di < r.fields.length ? r.fields[di] : ''));
  const det = detectDateOrder(dateStrings);
  const useOrder = order ?? det.order;

  const rowMap = new Map<string, BbtRow>();
  const skipped: string[] = [];
  const unitsSeen = new Set<string>();
  const todayKey = dkey(today());

  for (const r of records) {
    const f = r.fields;
    if (di >= f.length || ti >= f.length) {
      skipped.push(`Line ${r.lineNo}: missing columns`);
      continue;
    }
    const dt = parseImportDate(f[di], useOrder);
    if (!dt) {
      skipped.push(`Line ${r.lineNo}: unreadable date "${f[di]}"`);
      continue;
    }
    const key = dkey(dt);
    if (key > todayKey) {
      skipped.push(`Line ${r.lineNo}: date is in the future`);
      continue;
    }
    const v = parseNumber(f[ti]);
    if (v === null) {
      skipped.push(`Line ${r.lineNo}: no temperature`);
      continue;
    }
    let c: number | null = null;
    if (unit !== 'fahrenheit' && v >= 34 && v <= 42) {
      c = v;
      unitsSeen.add('C');
    } else if (unit !== 'celsius' && v >= 93 && v <= 108) {
      c = Number((((v - 32) * 5) / 9).toFixed(2));
      unitsSeen.add('F');
    }
    if (c === null) {
      skipped.push(`Line ${r.lineNo}: temperature ${v} is outside the plausible range`);
      continue;
    }
    rowMap.set(key, { date: key, celsius: c });
  }

  const sorted = Array.from(rowMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  return {
    rows: sorted,
    skipped,
    ambiguousDates: !order && det.ambiguous,
    unitsSeen: Array.from(unitsSeen),
  };
}
