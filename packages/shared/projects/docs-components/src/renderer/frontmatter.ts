/** The fields of a file's frontmatter, in their order; a field without a value is left out. */
export type Frontmatter = Readonly<Record<string, string | undefined>>;

/** What YAML would read as something other than the string itself: a number, a boolean, null. */
const TYPED = /^(?:[-+]?(?:\d[\d_]*)?(?:\.\d+)?(?:e[-+]?\d+)?|true|false|yes|no|on|off|null|~)$/i;

/**
 * Whether a value can stay unquoted: it starts with a letter or digit, so with no YAML indicator, and holds neither
 * `: ` nor ` #`. URLs, versions and most descriptions stay readable that way: `https://…`, `4.12.0`.
 */
const isPlain = (value: string): boolean =>
  /^[a-z\d]/i.test(value) && !/:(?:\s|$)|\s#|\s$/.test(value) && !TYPED.test(value);

const toScalar = (key: string, value: string): string => {
  if (/[\n\r]/.test(value)) {
    throw new Error(`Frontmatter field "${key}" must be a single line: ${JSON.stringify(value)}`);
  }
  return isPlain(value) ? value : `'${value.replaceAll("'", "''")}'`;
};

/**
 * YAML frontmatter for a Markdown file, so an agent can read what a file is without reading it: one `key: value` line
 * per field with a value, single-quoted where YAML would otherwise misread it.
 *
 * @example
 * frontmatter({ title: 'React: Getting Started', version: '4.12.0' });
 * // ---
 * // title: 'React: Getting Started'
 * // version: 4.12.0
 * // ---
 */
export const frontmatter = (fields: Frontmatter): string => {
  const lines = Object.entries(fields).flatMap(([key, value]) =>
    value === undefined ? [] : [`${key}: ${toScalar(key, value)}`]
  );
  return `---\n${lines.join('\n')}\n---\n\n`;
};
