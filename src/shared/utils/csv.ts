/**
 * Semicolon, not comma: spreadsheets set to Brazilian Portuguese use the comma as the decimal
 * separator and split columns on semicolons.
 */
const DELIMITER = ';';
const LINE_BREAK = '\r\n';
/** Lets spreadsheets detect UTF-8, so accents open correctly. */
export const CSV_BYTE_ORDER_MARK = '﻿';

// Cells starting like a formula would run as one when the file is opened (CSV injection).
const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /[";\r\n]/;

function toCell(value: string): string {
  // Formatted values use non-breaking spaces ("R$ 149,90"), which spreadsheets do not parse.
  const text = value.replace(/ /g, ' ');
  const safe = FORMULA_PREFIX.test(text) ? `'${text}` : text;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Spreadsheet-ready CSV text: the first row is the header. */
export function buildCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(toCell).join(DELIMITER)).join(LINE_BREAK);
}
