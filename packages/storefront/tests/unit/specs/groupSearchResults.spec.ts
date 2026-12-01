import { describe, expect, test } from 'vitest';
import {
  excerptFromFirstMatch,
  groupSearchResults,
  pageNameFirstInCategory,
  type SearchCategory,
  tabNameFirstInPage,
  toDocsHref,
} from '@/components/search/groupSearchResults';
import type { PagefindFragment, PagefindResult, PagefindSubResult, SearchItem } from '@/lib/pagefind/client';

const item = (
  url: string,
  meta: Record<string, string>,
  extra: Partial<PagefindResult> = {},
  subResults: PagefindSubResult[] = [],
  fragment: Partial<PagefindFragment> = {}
): SearchItem => ({
  result: { id: url, score: 1, data: async () => ({}) as PagefindFragment, ...extra },
  data: { url, content: '', excerpt: '', meta, weighted_locations: [], sub_results: subResults, ...fragment },
});
const accordion = { category: 'Components', page: 'Accordion' };

// A page result whose content has matches at the given word positions. Pagefind reports 512.143310546875 for the
// same word at weight 1, and less for a longer word that starts with the typed one.
const pageItem = (
  page: string,
  content: string,
  matches: { location: number; weight?: number; balanced_score?: number }[],
  category = 'Components'
): SearchItem =>
  item(`/${page}/`, { category, page }, {}, [], {
    content,
    weighted_locations: matches.map(({ location, weight = 1, balanced_score = 512.143310546875 }) => ({
      location,
      weight,
      balanced_score,
    })),
  });

const outline = (categories: SearchCategory[]) =>
  categories.map(({ category, pages }) => ({
    category,
    pages: pages.map(({ page, tabs }) => ({ page, tabs: tabs.map(({ tab }) => tab) })),
  }));

describe('groupSearchResults()', () => {
  const items = [
    item('/components/accordion/accessibility/', { ...accordion, tab: 'Accessibility' }),
    item('/components/button/usage/', { category: 'Components', page: 'Button', tab: 'Usage' }),
    item('/components/accordion/examples/', { ...accordion, tab: 'Examples' }),
    item('/news/changelog/', { category: 'News', page: 'Changelog' }),
  ];

  test('should group by category, page and tab in the order of the first result of each', () => {
    expect(outline(groupSearchResults(items))).toStrictEqual([
      {
        category: 'Components',
        pages: [
          { page: 'Accordion', tabs: ['Accessibility', 'Examples'] },
          { page: 'Button', tabs: ['Usage'] },
        ],
      },
      { category: 'News', pages: [{ page: 'Changelog', tabs: [''] }] },
    ]);
  });

  test('should give a page the address without its tab segment', () => {
    const [components, news] = groupSearchResults(items);

    expect(components.pages[0].url).toBe('/components/accordion/');
    expect(news.pages[0].url).toBe('/news/changelog/');
  });

  test('should give a page without a tab one tab with an empty name', () => {
    const [news] = groupSearchResults([item('/news/changelog/', { category: 'News', page: 'Changelog' })]);

    expect(news.pages[0].tabs).toHaveLength(1);
    expect(news.pages[0].tabs[0].tab).toBe('');
  });

  test('should take the excerpt from the top of the page and keep the other sub results as sections', () => {
    const top = { title: 'Accordion', url: '/components/accordion/examples/', excerpt: 'top of page' };
    const mainHeading = {
      title: 'Accordion',
      url: '/components/accordion/examples/#main-heading',
      excerpt: 'main heading',
      anchor: { id: 'main-heading' },
    };
    const stickySummary = {
      title: 'Sticky Summary',
      url: '/components/accordion/examples/#sticky-summary',
      excerpt: 'sticky summary',
      anchor: { id: 'sticky-summary' },
    };
    const [components] = groupSearchResults([
      item('/components/accordion/examples/', { ...accordion, tab: 'Examples' }, {}, [top, mainHeading, stickySummary]),
    ]);
    const [tab] = components.pages[0].tabs;

    expect(tab.excerpt).toBe('top of page');
    expect(tab.sections).toStrictEqual([stickySummary]);
  });

  test('should give an empty excerpt and no sections without sub results', () => {
    const [components] = groupSearchResults([
      item('/components/accordion/examples/', { ...accordion, tab: 'Examples' }),
    ]);
    const [tab] = components.pages[0].tabs;

    expect(tab.excerpt).toBe('');
    expect(tab.sections).toStrictEqual([]);
  });

  test('should mark a tab as found by name only when Pagefind matched the tab field', () => {
    const [components] = groupSearchResults([
      item('/components/accordion/examples/', { ...accordion, tab: 'Examples' }, { matchedMetaFields: ['tab'] }),
      item('/components/accordion/usage/', { ...accordion, tab: 'Usage' }),
    ]);
    const [examples, usage] = components.pages[0].tabs;

    expect(examples.byTabName).toBe(true);
    expect(usage.byTabName).toBe(false);
  });

  test('should fall back to "No category field" and to the title without category and page', () => {
    const [group] = groupSearchResults([item('/license/', { title: 'License' })]);

    expect(group.category).toBe('No category field');
    expect(group.pages[0].page).toBe('License');
  });
});

describe('tabNameFirstInPage()', () => {
  test('should put the tabs found by name first inside a page and keep the order otherwise', () => {
    const categories = groupSearchResults([
      item('/components/button/usage/', { category: 'Components', page: 'Button', tab: 'Usage' }),
      item('/components/button/api/', { category: 'Components', page: 'Button', tab: 'API' }),
      item('/components/accordion/accessibility/', { ...accordion, tab: 'Accessibility' }),
      item('/components/accordion/examples/', { ...accordion, tab: 'Examples' }, { matchedMetaFields: ['tab'] }),
      item('/components/accordion/usage/', { ...accordion, tab: 'Usage' }),
      item('/news/changelog/', { category: 'News', page: 'Changelog' }),
      item(
        '/must-know/accessibility/',
        { category: 'Must Know', page: 'Accessibility' },
        { matchedMetaFields: ['tab'] }
      ),
    ]);

    expect(outline(tabNameFirstInPage(categories))).toStrictEqual([
      {
        category: 'Components',
        pages: [
          { page: 'Button', tabs: ['Usage', 'API'] },
          { page: 'Accordion', tabs: ['Examples', 'Accessibility', 'Usage'] },
        ],
      },
      { category: 'News', pages: [{ page: 'Changelog', tabs: [''] }] },
      { category: 'Must Know', pages: [{ page: 'Accessibility', tabs: [''] }] },
    ]);
  });
});

describe('pageNameFirstInCategory()', () => {
  const order = (items: SearchItem[]) => outline(pageNameFirstInCategory(groupSearchResults(items)));
  const pages = (items: SearchItem[]) => order(items)[0].pages.map(({ page }) => page);

  test('should put a page first when every word of its name is matched', () => {
    expect(
      pages([
        pageItem('Button Pure', 'Button Pure Table of Contents', [{ location: 0 }]),
        pageItem('Button', 'Button Table of Contents', [{ location: 0 }]),
      ])
    ).toStrictEqual(['Button', 'Button Pure']);
  });

  test('should put a longer matched name before a shorter one', () => {
    expect(
      pages([
        pageItem('Link', 'Link Usage of a tile', [{ location: 0 }, { location: 4 }]),
        pageItem('Link Tile', 'Link Tile Usage', [{ location: 0 }, { location: 1 }]),
      ])
    ).toStrictEqual(['Link Tile', 'Link']);
  });

  test('should put the more closely matched of two names of the same length first', () => {
    expect(
      pages([
        pageItem('Textarea', 'Textarea Usage', [{ location: 0, balanced_score: 221.4163055419922 }]),
        pageItem('Text', 'Text Usage', [{ location: 0 }]),
      ])
    ).toStrictEqual(['Text', 'Textarea']);
  });

  test('should keep the found order of two names matched equally closely at different weights', () => {
    expect(
      pages([
        pageItem('Link', 'Usage of a link', [{ location: 3 }]),
        pageItem('Button', 'Button Usage', [{ location: 0, weight: 7, balanced_score: 25095.0234375 }]),
      ])
    ).toStrictEqual(['Link', 'Button']);
  });

  test('should match a word of the name whatever its case and the punctuation around it', () => {
    expect(
      pages([
        pageItem('Button', 'Button Usage', []),
        pageItem('Accessibility', "accessibility: Do's and Don'ts", [{ location: 0 }]),
      ])
    ).toStrictEqual(['Accessibility', 'Button']);
  });

  test('should find a matched word at the word position Pagefind counts', () => {
    // Pagefind starts a new word at a line break and at a space, and not at a byte order mark.
    const content = `Table\nof Con${String.fromCharCode(0xfeff)}tents Button`;

    expect(pages([pageItem('Popover', 'Popover', []), pageItem('Button', content, [{ location: 3 }])])).toStrictEqual([
      'Button',
      'Popover',
    ]);
  });

  test('should keep the order of categories and of pages whose name is not matched', () => {
    expect(
      order([
        pageItem('Angular', 'Angular Testing a button', [{ location: 3 }], 'Developing'),
        pageItem('Popover', 'Popover Configurator with a button', [{ location: 4 }]),
        pageItem('Button Pure', 'Button Pure Table of Contents', [{ location: 0 }]),
        pageItem('Button', 'Button Table of Contents', [{ location: 0 }]),
      ])
    ).toStrictEqual([
      { category: 'Developing', pages: [{ page: 'Angular', tabs: [''] }] },
      {
        category: 'Components',
        pages: [
          { page: 'Button', tabs: [''] },
          { page: 'Popover', tabs: [''] },
          { page: 'Button Pure', tabs: [''] },
        ],
      },
    ]);
  });
});

describe('excerptFromFirstMatch()', () => {
  test('should keep the 3 words before the first match and mark the dropped text with an ellipsis', () => {
    expect(excerptFromFirstMatch('one two three four five six <mark>seven</mark> eight')).toBe(
      '… four five six <mark>seven</mark> eight'
    );
  });

  test('should keep an excerpt whose first match is within its first 3 words', () => {
    expect(excerptFromFirstMatch('one two <mark>three</mark> four')).toBe('one two <mark>three</mark> four');
  });

  test('should keep an excerpt without a match', () => {
    expect(excerptFromFirstMatch('no match here')).toBe('no match here');
  });

  test('should keep a match that contains punctuation whole', () => {
    expect(excerptFromFirstMatch('a b c d e <mark>skip-link-target="#after-carousel"</mark> f')).toBe(
      '… c d e <mark>skip-link-target="#after-carousel"</mark> f'
    );
  });
});

describe('toDocsHref()', () => {
  test('should drop the slash before the hash', () => {
    expect(toDocsHref('/components/accordion/examples/#sticky-summary')).toBe(
      '/components/accordion/examples#sticky-summary'
    );
  });

  test('should drop the trailing slash', () => {
    expect(toDocsHref('/components/accordion/')).toBe('/components/accordion');
  });
});
