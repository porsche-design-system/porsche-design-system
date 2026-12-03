import type { Framework } from '@porsche-design-system/shared/models';

/**
 * The frontmatter of every Markdown file, so an agent can tell what a file is without reading it. Every output writes
 * the same fields, the Storefront and the skills alike.
 */
export type Frontmatter = {
  /** The file's title: its page, and its tab if it has one, e.g. `React: Getting Started`. */
  title: string;
  description?: string;
  /** The HTML page the file mirrors, e.g. `https://designsystem.porsche.com/v4/developing/react/getting-started/`. */
  url: string;
  /** The version of the Porsche Design System the file describes, e.g. `4.12.0`. */
  version: string;
  /** For a page written for one framework, and for the variant of a page for one framework. */
  framework?: Framework;
};

/** The order the fields are written in, whatever order they are passed in. */
const FIELDS = [
  'title',
  'description',
  'url',
  'version',
  'framework',
] as const satisfies readonly (keyof Frontmatter)[];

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
 * YAML frontmatter for a Markdown file: one `key: value` line per field with a value, in a fixed order, single-quoted
 * where YAML would otherwise misread it.
 *
 * @example
 * frontmatter({ title: 'React: Getting Started', url: 'https://…/getting-started/', version: '4.12.0' });
 * // ---
 * // title: 'React: Getting Started'
 * // url: https://…/getting-started/
 * // version: 4.12.0
 * // ---
 */
export const frontmatter = (fields: Frontmatter): string => {
  const lines = FIELDS.flatMap((key) => {
    const value = fields[key];
    return value === undefined ? [] : [`${key}: ${toScalar(key, value)}`];
  });
  return `---\n${lines.join('\n')}\n---\n\n`;
};
