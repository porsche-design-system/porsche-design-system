import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';
import { applyRules, type Rule, searchIndexRules, searchRoutes } from './searchIndexRules';

const context = { category: 'Components', page: 'Accordion', tab: 'Examples' };
const page = `<html><body><header>Repository</header><main id="main-content">
  <p-heading id="main-heading">Accordion</p-heading>
  <div class="playground">demo</div>
  <p-heading id="sticky-summary"><template shadowrootmode="open"><slot></slot>shadow</template>Sticky   summary
    <p-link-pure title="Link to this heading"><a href="#sticky-summary">#</a></p-link-pure></p-heading>
  <p-heading>Fixed a bug <p-link-pure><a href="https://github.com/porsche-design-system/porsche-design-system/pull/2418">#2418</a></p-link-pure></p-heading>
  <p>text</p></main></body></html>`;
const $ = (html: string) => cheerio.load(html);

describe('applyRules with searchIndexRules', () => {
  const result = $(applyRules(page, searchIndexRules, context).html);

  it('marks the main content as the indexed body and leaves the header out', () => {
    expect(result('#main-content').attr('data-pagefind-body')).toBe('');
    expect(result('header').attr('data-pagefind-body')).toBeUndefined();
  });

  it('ignores the playground', () => {
    expect(result('.playground').attr('data-pagefind-ignore')).toBe('');
  });

  it('ignores the anchor link of a heading, so its # is not in the excerpt', () => {
    expect(result('#sticky-summary p-link-pure').attr('data-pagefind-ignore')).toBe('');
  });

  it('keeps any other link in a heading searchable', () => {
    expect(result('p-link-pure:not([title])').attr('data-pagefind-ignore')).toBeUndefined();
  });

  it('titles a section by the heading text without the anchor and the template', () => {
    expect(result('#sticky-summary').attr('data-pagefind-title')).toBe('Sticky summary');
  });

  it('takes the page title from the main heading', () => {
    expect(result('#main-heading').attr('data-pagefind-meta')).toBe('title');
  });

  it('stores category, page and tab as fields of the main content', () => {
    const main = result('#main-content');
    expect(main.attr('data-search-category')).toBe('Components');
    expect(main.attr('data-search-page')).toBe('Accordion');
    expect(main.attr('data-search-tab')).toBe('Examples');
    expect(main.attr('data-pagefind-meta')).toBe(
      'category[data-search-category], page[data-search-page], tab[data-search-tab]'
    );
  });

  it('gives a page without a tab no tab field', () => {
    const main = $(applyRules(page, searchIndexRules, { ...context, tab: '' }).html)('#main-content');
    expect(main.attr('data-search-tab')).toBeUndefined();
    expect(main.attr('data-pagefind-meta')).toBe('category[data-search-category], page[data-search-page]');
  });
});

describe('applyRules with searchIndexRules on headings', () => {
  const headings = `<html><body><main id="main-content">
  <p-heading id="main-heading"><template shadowrootmode="open"><style>h2{}</style><h1 class="root"><slot></slot></h1></template>Accordion</p-heading>
  <p-heading id="sticky-summary"><template shadowrootmode="open"><h2 class="root"><slot></slot></h2></template>Sticky summary</p-heading>
  <p-heading><template shadowrootmode="open"><h6 class="root"><slot></slot></h6></template>Note</p-heading>
  <p-heading id="plain">No template</p-heading></main></body></html>`;
  const result = $(applyRules(headings, searchIndexRules, context).html);

  it('weights a heading like Pagefind weights its level', () => {
    expect(result('#main-heading').attr('data-pagefind-weight')).toBe('7');
    expect(result('#sticky-summary').attr('data-pagefind-weight')).toBe('6');
    expect(result('p-heading:not([id])').attr('data-pagefind-weight')).toBe('2');
  });

  it('gives a heading without a level no weight', () => {
    expect(result('#plain').attr('data-pagefind-weight')).toBeUndefined();
  });
});

describe('applyRules with searchIndexRules on group headings', () => {
  const heading = (id: string, level: number, text: string) =>
    `<p-heading id="${id}"><template shadowrootmode="open"><h${level} class="root"><slot></slot></h${level}></template>${text} <a href="#${id}">#</a></p-heading>`;
  const titles = (body: string, tab = 'API') => {
    const result = $(
      applyRules(`<html><body><main id="main-content">${body}</main></body></html>`, searchIndexRules, {
        ...context,
        tab,
      }).html
    );
    return result('p-heading[id]')
      .map((_, el) => `${el.attribs.id}: ${el.attribs['data-pagefind-title'] ?? '-'}`)
      .get();
  };
  const table = '<p-table>text</p-table>';
  const apiPage =
    `${heading('main-heading', 1, 'Select')}${heading('select', 2, 'Select')}${heading('properties', 2, 'Properties')}${table}` +
    `${heading('events', 2, 'Events')}${table}${heading('select-option', 2, 'Select Option')}${heading('properties', 2, 'Properties')}${table}`;

  it('does not make a heading with no table under it a section, and puts its text in front of the following titles', () => {
    expect(titles(apiPage)).toEqual([
      'main-heading: Select',
      'select: -',
      'properties: Select › Properties',
      'events: Select › Events',
      'select-option: -',
      'properties: Select Option › Properties',
    ]);
  });

  it('lets a heading with a sentence and no table under it group the following titles', () => {
    expect(
      titles(
        `${heading('select', 2, 'Select')}${heading('properties', 2, 'Properties')}${table}` +
          `${heading('select-option', 2, 'Select Option')}<p>Only valid inside p-select.</p>` +
          `${heading('select-option-properties', 2, 'Properties')}${table}`
      )
    ).toEqual([
      'select: -',
      'properties: Select › Properties',
      'select-option: -',
      'select-option-properties: Select Option › Properties',
    ]);
  });

  it('leaves headings with no table under them unchanged outside an API tab', () => {
    expect(titles(apiPage, 'Usage')).toEqual([
      'main-heading: Select',
      'select: Select',
      'properties: Properties',
      'events: Events',
      'select-option: Select Option',
      'properties: Properties',
    ]);
  });

  it('ends a group at a heading of a higher level', () => {
    expect(
      titles(`${heading('group', 3, 'Group')}${heading('a', 3, 'A')}${table}${heading('b', 2, 'B')}${table}`)
    ).toEqual(['group: -', 'a: Group › A', 'b: B']);
  });

  it('ends no group at a heading without a level', () => {
    expect(
      titles(
        `${heading('group', 2, 'Group')}<p-heading id="plain">Plain</p-heading>${table}${heading('a', 2, 'A')}${table}`
      )
    ).toEqual(['group: -', 'plain: Group › Plain', 'a: Group › A']);
  });

  it('groups lower-level headings until the next group heading', () => {
    expect(
      titles(
        `${heading('v2', 2, 'V2')}${heading('added', 3, 'Added')}${table}${heading('fixed', 3, 'Fixed')}${table}` +
          `${heading('v1', 2, 'V1')}${heading('added', 3, 'Added')}${table}`
      )
    ).toEqual(['v2: -', 'added: V2 › Added', 'fixed: V2 › Fixed', 'v1: -', 'added: V1 › Added']);
  });

  it('keeps the main heading a section when a heading follows it directly', () => {
    expect(titles(`${heading('main-heading', 1, 'Accordion')}${heading('a', 2, 'A')}${table}`)).toEqual([
      'main-heading: Accordion',
      'a: A',
    ]);
  });

  it('does not count a table in a playground as a table under a heading', () => {
    expect(
      titles(
        `${heading('group', 2, 'Group')}<div class="playground"><p-table>demo</p-table></div>${heading('a', 2, 'A')}${table}`
      )
    ).toEqual(['group: -', 'a: Group › A']);
  });
});

describe('applyRules', () => {
  const weightRule: Rule = { enabled: true, action: 'weight', selector: 'p-heading[id]', value: '7' };

  it('sets the weight of an enabled weight rule', () => {
    const { html } = applyRules(page, [weightRule], context);
    expect($(html)('#main-heading').attr('data-pagefind-weight')).toBe('7');
  });

  it('skips a disabled rule', () => {
    const { html, reports } = applyRules(page, [{ ...weightRule, enabled: false }], context);
    expect($(html)('[data-pagefind-weight]').length).toBe(0);
    expect(reports[0].matches).toBe(0);
  });

  it('writes the category of a filter rule as a Pagefind filter', () => {
    const filterRule: Rule = {
      enabled: true,
      selector: '#main-content',
      action: 'filter',
      key: 'category',
      value: '{category}',
    };
    const { html } = applyRules(page, [filterRule], { category: 'Patterns', page: 'Forms', tab: '' });
    expect($(html)('#main-content').attr('data-pagefind-filter')).toBe('category:Patterns');
  });

  it('reports an invalid selector instead of throwing', () => {
    const { reports } = applyRules(page, [{ ...weightRule, selector: 'p-heading[[' }], context);
    expect(reports[0].error).toBeDefined();
  });
});

describe('searchRoutes', () => {
  it('lists a page with tabs once per tab and a page without tabs once', () => {
    expect(searchRoutes).toContainEqual({
      route: '/components/accordion/examples',
      category: 'Components',
      page: 'Accordion',
      tab: 'Examples',
    });
    expect(searchRoutes).toContainEqual({ route: '/news/changelog', category: 'News', page: 'Changelog', tab: '' });
  });
});
