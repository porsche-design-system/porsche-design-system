import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';
import { applyRules, type Rule, searchIndexRules, searchRoutes } from './searchIndexRules';

const context = { category: 'Components', page: 'Accordion', tab: 'Examples' };
const page = `<html><body><header>Repository</header><main id="main-content">
  <p-heading id="main-heading">Accordion</p-heading>
  <div class="playground">demo</div>
  <p-heading id="sticky-summary"><template shadowrootmode="open"><slot></slot>shadow</template>Sticky   summary
    <a href="#sticky-summary">#</a></p-heading>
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
