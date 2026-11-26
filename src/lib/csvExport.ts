import type { FinanceEntry } from '../types';

const FORMULA_INJECTION_REGEX = /^[\s\u0000-\u001F]*[=+\-@\t\r]/;

/**
 * Formats a single CSV cell safely:
 * - Preserves finite numbers (including negative values) as unquoted numeric literals.
 * - Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) on text fields.
 * - Escapes quotes per RFC 4180.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  let text = String(value);
  if (FORMULA_INJECTION_REGEX.test(text)) {
    text = `'${text}`;
  }
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}

export type FinanceCsvRow = Pick<
  FinanceEntry,
  'entryDate' | 'type' | 'category' | 'title' | 'amount' | 'targetAmount'
>;

/**
 * Builds an Excel-compatible UTF-8 (with BOM) CSV string for user-entered finance records.
 */
export function buildFinanceCsv(entries: FinanceCsvRow[]): string {
  const header = ['date', 'type', 'category', 'title', 'amount', 'targetAmount'].join(',');
  const rows = entries.map((e) =>
    [
      sanitizeCsvCell(e.entryDate || ''),
      sanitizeCsvCell(e.type),
      sanitizeCsvCell(e.category),
      sanitizeCsvCell(e.title || ''),
      sanitizeCsvCell(e.amount),
      sanitizeCsvCell(e.targetAmount ?? ''),
    ].join(',')
  );
  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}
