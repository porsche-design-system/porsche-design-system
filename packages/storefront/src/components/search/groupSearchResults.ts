import type { PagefindFragment, PagefindResult, PagefindSubResult, SearchItem } from '@/lib/pagefind/client';
import type { DocsHref } from '@/links';

export type SearchTab = {
  tab: string;
  url: string;
  score: number;
  byTabName: boolean;
  pageNameMatch: number;
  excerpt: string;
  sections: PagefindSubResult[];
};
export type SearchPage = { page: string; url: string; tabs: SearchTab[] };
export type SearchCategory = { category: string; pages: SearchPage[] };

const isFoundByTabName = (result: PagefindResult): boolean => (result.matchedMetaFields ?? []).includes('tab');

const isTop = (sub: PagefindSubResult): boolean => !sub.anchor || sub.anchor.id === 'main-heading';

const toPlainWord = (word: string): string => word.toLowerCase().replace(/[^a-z0-9]/g, '');

/** How closely Pagefind matched the least closely matched word of the page name. 0 when one is not matched. */
const getPageNameMatch = (page: string, { content, weighted_locations }: PagefindFragment): number => {
  // A location is a word position in the content, counted with the `word_separators` of pagefind.js.
  const words = content.split(/[^\S\u{FEFF}]+/u);
  const closeness = new Map<string, number>();

  for (const { location, weight, balanced_score } of weighted_locations) {
    const word = toPlainWord(words[location]);
    // The score holds the squared weight. Without rounding the same closeness differs between two weights.
    closeness.set(word, Math.max(closeness.get(word) ?? 0, Math.round(balanced_score / weight ** 2)));
  }

  return Math.min(...page.split(' ').map((word) => closeness.get(toPlainWord(word)) ?? 0));
};

/** Groups Pagefind's flat results by category, page and tab. Every level keeps the order of its best result. */
export const groupSearchResults = (items: SearchItem[]): SearchCategory[] => {
  const categories: SearchCategory[] = [];

  for (const { result, data } of items) {
    const { category = 'No category field', page = data.meta.title, tab = '' } = data.meta;

    let group = categories.find((entry) => entry.category === category);
    if (!group) {
      group = { category, pages: [] };
      categories.push(group);
    }

    let entry = group.pages.find((candidate) => candidate.page === page);
    if (!entry) {
      // A tab's address ends in its own segment. Without it the address is the page, leading to its first tab.
      entry = { page, url: tab ? data.url.replace(/[^/]+\/$/, '') : data.url, tabs: [] };
      group.pages.push(entry);
    }

    entry.tabs.push({
      tab,
      url: data.url,
      score: result.score,
      byTabName: isFoundByTabName(result),
      pageNameMatch: getPageNameMatch(page, data),
      excerpt: data.sub_results.find(isTop)?.excerpt ?? '',
      sections: data.sub_results.filter((sub) => !isTop(sub)),
    });
  }

  return categories;
};

/** Inside each page, puts the tabs whose name contains a searched word first. Categories and pages keep their order. */
export const tabNameFirstInPage = (categories: SearchCategory[]): SearchCategory[] => {
  for (const group of categories) {
    for (const entry of group.pages) entry.tabs.sort((a, b) => Number(b.byTabName) - Number(a.byTabName));
  }
  return categories;
};

/** Inside each category, puts the pages whose whole name Pagefind matched first. Categories keep their order. */
export const pageNameFirstInCategory = (categories: SearchCategory[]): SearchCategory[] => {
  // A longer name comes first, then the more closely matched one. A page without a match ranks last.
  const getRank = ({ page, tabs }: SearchPage): [number, number] => {
    const match = Math.max(...tabs.map(({ pageNameMatch }) => pageNameMatch));
    return match ? [page.split(' ').length, match] : [0, 0];
  };

  for (const group of categories) {
    group.pages.sort((a, b) => {
      const [wordsA, matchA] = getRank(a);
      const [wordsB, matchB] = getRank(b);
      return wordsB - wordsA || matchB - matchA;
    });
  }
  return categories;
};

/** Drops the text of an excerpt up to the 3 words before its first `<mark>`, so a one line row shows the match. */
export const excerptFromFirstMatch = (excerpt: string): string => {
  const matchIndex = excerpt.indexOf('<mark>');
  if (matchIndex === -1) return excerpt;
  // The last word is the part glued to the mark, empty after a space. An entity holds no space, so none is split.
  const words = excerpt.slice(0, matchIndex).split(/\s+/);
  return words.length > 4 ? `… ${words.slice(-4).join(' ')}${excerpt.slice(matchIndex)}` : excerpt;
};

/** Turns a Pagefind address into a sitemap route, which has no slash before `#` or at the end. */
export const toDocsHref = (url: string): DocsHref => url.replace(/\/(?=#|$)/, '') as DocsHref;
