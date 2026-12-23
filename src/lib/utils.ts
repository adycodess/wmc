import * as XLSX from 'xlsx';
import { EXCLUDED_NAMES } from './types';

/**
 * Normalize Indian mobile numbers to E.164 (+91XXXXXXXXXX) for matching while
 * preserving the original submitted formatting in `phone`.
 */
export function normalizePhoneNumber(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D+/g, '');
  if (digits.length < 8) return '';
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  return `+${digits}`;
}

export function isValidIndianPhone(raw: string): boolean {
  const norm = normalizePhoneNumber(raw);
  return /^\+\d{10,15}$/.test(norm);
}

/**
 * Normalize department/programme names strictly for filtering while keeping the
 * original submitted department text intact.
 */
export function normalizeDepartment(raw?: string | null): string {
  if (!raw) return 'Unspecified';
  const v = raw.trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
  if (!v) return 'Unspecified';
  if (/\b(bcom|commerce|accounting|finance|bba)\b/.test(v)) return 'Commerce';
  if (/\b(english|eng)\b/.test(v)) return 'English';
  if (/\b(economics|econ)\b/.test(v)) return 'Economics';
  if (/\b(computer science|cs|bca|comp sc)\b/.test(v)) return 'Computer Science';
  if (/\b(physics|phy)\b/.test(v)) return 'Physics';
  if (/\b(chemistry|chem)\b/.test(v)) return 'Chemistry';
  if (/\b(mathematics|maths|math)\b/.test(v)) return 'Mathematics';
  if (/\b(history|hist)\b/.test(v)) return 'History';
  if (/\b(political science|pol sc|poli sc)\b/.test(v)) return 'Political Science';
  if (/\b(philosophy|phil)\b/.test(v)) return 'Philosophy';
  if (/\b(sociology|socio)\b/.test(v)) return 'Sociology';
  if (/\b(botany)\b/.test(v)) return 'Botany';
  if (/\b(zoology|zoo)\b/.test(v)) return 'Zoology';
  if (/\b(microbiology|microbio)\b/.test(v)) return 'Microbiology';
  if (/\b(bengali|bangla)\b/.test(v)) return 'Bengali';
  if (/\b(sanskrit)\b/.test(v)) return 'Sanskrit';
  if (/\b(education|bed)\b/.test(v)) return 'Education';
  return raw.trim();
}

/**
 * Normalize year/semester strings strictly for filtering (e.g., Sem 1, Semester 1,
 * 1st Semester -> Semester I) while preserving the exact submitted value.
 */
export function normalizeSemester(raw?: string | null): string {
  if (!raw) return 'Unspecified';
  const v = raw.trim().toLowerCase();
  if (!v) return 'Unspecified';
  if (/\b(1st|sem\s*1|semester\s*1|sem\s*i\b|year\s*1\b|first)\b/.test(v)) return 'Semester I';
  if (/\b(2nd|sem\s*2|semester\s*2|sem\s*ii\b|second)\b/.test(v)) return 'Semester II';
  if (/\b(3rd|sem\s*3|semester\s*3|sem\s*iii\b|year\s*2\b|third)\b/.test(v)) return 'Semester III';
  if (/\b(4th|sem\s*4|semester\s*4|sem\s*iv\b|fourth)\b/.test(v)) return 'Semester IV';
  if (/\b(5th|sem\s*5|semester\s*5|sem\s*v\b|year\s*3\b|fifth)\b/.test(v)) return 'Semester V';
  if (/\b(6th|sem\s*6|semester\s*6|sem\s*vi\b|sixth)\b/.test(v)) return 'Semester VI';
  if (/\b(7th|sem\s*7|semester\s*7|sem\s*vii\b)\b/.test(v)) return 'Semester VII';
  if (/\b(8th|sem\s*8|semester\s*8|sem\s*viii\b)\b/.test(v)) return 'Semester VIII';
  if (/\b(pg|postgrad|msc|ma|mcom)\b/.test(v)) return 'Postgraduate';
  return raw.trim();
}

/**
 * Check whether a row matches an excluded person by name (exact token/full match
 * for Ady, Rishav, Supriyo Chakraborty) or a phone number linked to one of them.
 */
export function isExcludedName(fullName?: string | null): boolean {
  if (!fullName) return false;
  const cleaned = fullName
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return false;
  const tokens = cleaned.split(' ');
  return EXCLUDED_NAMES.some((ex) => {
    if (cleaned === ex) return true;
    if (ex.includes(' ')) {
      return cleaned.includes(ex);
    }
    return tokens.includes(ex);
  });
}

/**
 * Compare two names loosely to decide whether a phone-number match is confident
 * or should be flagged for administrator review.
 */
export function areNamesSimilar(a: string, b: string): boolean {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const na = clean(a);
  const nb = clean(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;

  const tokA = new Set(na.split(' ').filter((w) => w.length > 1));
  const tokB = new Set(nb.split(' ').filter((w) => w.length > 1));
  if (tokA.size === 0 || tokB.size === 0) return false;
  let shared = 0;
  for (const t of tokA) {
    if (tokB.has(t)) shared += 1;
  }
  return shared / Math.max(tokA.size, tokB.size) >= 0.5;
}

export function generateRegistrationId(prefix = 'WMF-2026'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const buf = new Uint32Array(6);
  crypto.getRandomValues(buf);
  for (let i = 0; i < buf.length; i += 1) {
    suffix += chars[buf[i] % chars.length];
  }
  return `${prefix}-${suffix}`;
}

export function generateCertificateId(year = 2026): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const buf = new Uint32Array(6);
  crypto.getRandomValues(buf);
  for (let i = 0; i < buf.length; i += 1) {
    suffix += chars[buf[i] % chars.length];
  }
  return `WMC-${year}-${suffix}`;
}

export function generateReceiptNumber(prefix = 'WMC-DON'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const buf = new Uint32Array(6);
  crypto.getRandomValues(buf);
  for (let i = 0; i < buf.length; i += 1) {
    suffix += chars[buf[i] % chars.length];
  }
  return `${prefix}-${suffix}`;
}

export function safeUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatTimestamp(value: unknown): string {
  if (!value) return '—';
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime())
      ? value
      : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (value instanceof Date) {
    return value.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const ts = value as { toDate: () => Date };
    return ts.toDate().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return '—';
}

export function exportRowsToExcel(
  rows: Record<string, unknown>[],
  fileName: string,
  sheetName = 'Records',
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export function exportRowsToCsv(rows: Record<string, unknown>[], fileName: string): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(data: unknown, fileName: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function parseSpreadsheetFile(
  file: File,
): Promise<{ headers: string[]; rows: Record<string, string>[] }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    return { headers: [], rows: [] };
  }
  const sheet = workbook.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });
  const headerSet = new Set<string>();
  const rows = rawRows.map((row) => {
    const normalized: Record<string, string> = {};
    for (const [key, val] of Object.entries(row)) {
      const cleanKey = key.trim();
      if (!cleanKey) continue;
      headerSet.add(cleanKey);
      normalized[cleanKey] = String(val ?? '').trim();
    }
    return normalized;
  });
  return { headers: Array.from(headerSet), rows };
}

export function sanitizeDocId(input: string): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 100);
}
