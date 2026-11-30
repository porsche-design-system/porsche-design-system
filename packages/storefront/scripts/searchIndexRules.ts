import * as cheerio from 'cheerio';
import { type Category, getPath, sitemap } from '../src/sitemap';

/** Turns a rendered page and a list of rules into the HTML handed to Pagefind (#3803). */

export type RuleAction = 'body' | 'ignore' | 'section' | 'field' | 'weight';

export type Rule = {
  enabled: boolean;
  selector: string;
  action: RuleAction;
  /** The field name of a `field` rule. */
  key?: string;
  /**
   * The value of a `field` or `weight` rule. A `field` without one takes the text of the element. A `weight` without
   * one takes Pagefind's weight for the heading level in the element's template, 7 for `h1` down to 2 for `h6`.
   */
  value?: string;
};

/** Where a page sits in the sitemap. A `field` value can use `{category}`, `{page}` and `{tab}`. */
export type PageContext = { category: string; page: string; tab: string };

export type RuleReport = { matches: number; samples: string[]; error?: string };

export const searchIndexRules: Rule[] = [
  { enabled: true, selector: '#main-content', action: 'body' },
  { enabled: true, selector: '.playground', action: 'ignore' },
  { enabled: true, selector: 'p-heading[id]', action: 'section' },
  { enabled: true, selector: 'p-heading', action: 'weight' },
  { enabled: true, selector: '#main-heading', action: 'field', key: 'title' },
  { enabled: true, selector: '#main-content', action: 'field', key: 'category', value: '{category}' },
  { enabled: true, selector: '#main-content', action: 'field', key: 'page', value: '{page}' },
  { enabled: true, selector: '#main-content', action: 'field', key: 'tab', value: '{tab}' },
];

export const searchRoutes: (PageContext & { route: string })[] = Object.entries(
  sitemap as Record<string, Category>
).flatMap(([categoryKey, category]) =>
  Object.entries(category.pages).flatMap(([pageKey, page]) =>
    page.tabs
      ? Object.entries(page.tabs).map(([tabKey, tab]) => ({
          route: getPath(categoryKey, pageKey, tabKey),
          category: category.name,
          page: page.name,
          tab: tab.name,
        }))
      : [{ route: getPath(categoryKey, pageKey), category: category.name, page: page.name, tab: '' }]
  )
);

const shorten = (text: string, length: number): string => (text.length > length ? `${text.slice(0, length)}…` : text);

const openingTag = (tagName: string, attribs: Record<string, string>): string =>
  shorten(
    `<${tagName}${Object.entries(attribs)
      .map(([name, value]) => (value === '' ? ` ${name}` : ` ${name}="${shorten(value, 60)}"`))
      .join('')}>`,
    240
  );

export const applyRules = (
  html: string,
  rules: Rule[],
  context: PageContext
): { html: string; reports: RuleReport[] } => {
  const $ = cheerio.load(html);

  const reports = rules.map((rule): RuleReport => {
    if (!rule.enabled) return { matches: 0, samples: [] };

    try {
      const matched = $(rule.selector);

      matched.each((_, el) => {
        const element = $(el);

        switch (rule.action) {
          case 'body':
            element.attr('data-pagefind-body', '');
            break;
          case 'ignore':
            element.attr('data-pagefind-ignore', '');
            break;
          case 'section': {
            const clone = element.clone();
            clone.find('template').remove();
            // An anchored heading ends with its own "#" link.
            const title = clone.text().replace(/\s+/g, ' ').trim().replace(/\s*#$/, '');
            element.attr('data-pagefind-title', title);
            break;
          }
          case 'field': {
            const value = (rule.value ?? '').replace(
              /\{(category|page|tab)\}/g,
              (_match, name: keyof PageContext) => context[name]
            );
            // A page without a tab leaves `{tab}` empty. It gets no field, or the field would take the element's text.
            if (rule.value && !value) break;
            // An inline value swallows the rest of the attribute. Several fields on one element need the attribute form.
            if (value) element.attr(`data-search-${rule.key}`, value);
            const entry = value ? `${rule.key}[data-search-${rule.key}]` : `${rule.key}`;
            element.attr('data-pagefind-meta', [element.attr('data-pagefind-meta'), entry].filter(Boolean).join(', '));
            break;
          }
          case 'weight': {
            // The real heading sits in the template, which Pagefind skips, so its text would count as plain text.
            const level = element
              .children('template')
              .html()
              ?.match(/<h([1-6])[\s>]/)?.[1];
            const weight = rule.value || (level && `${8 - Number(level)}`);
            if (weight) element.attr('data-pagefind-weight', weight);
            break;
          }
        }
      });

      return {
        matches: matched.length,
        samples: matched
          .slice(0, 3)
          .map((_, el) => ('attribs' in el ? openingTag(el.tagName, el.attribs) : ''))
          .get(),
      };
    } catch (error) {
      return { matches: 0, samples: [], error: (error as Error).message };
    }
  });

  return { html: $.html(), reports };
};
