/**
 * Collapse whitespace and escape table-breaking characters for a single markdown cell. Backslashes are
 * escaped before pipes so an escaped pipe already in the text (`\|`) is not misread as a live delimiter.
 */
export const escapeCell = (text: string): string =>
  text.replace(/\s+/g, ' ').trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

export const markdownTable = (headers: string[], rows: string[][]): string =>
  [headers, headers.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
