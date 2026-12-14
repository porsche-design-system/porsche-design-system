import { PIcon } from '@porsche-design-system/components-react/ssr';
import type React from 'react';
import { DocsLink } from '@/components/common/DocsLink';
import {
  excerptFromFirstMatch,
  type SearchCategory,
  type SearchPage,
  type SearchTab,
  toDocsHref,
} from '@/components/search/groupSearchResults';
import { SearchRecommendations } from './SearchRecommendations';

export type SearchStatus = 'idle' | 'searching' | 'done' | 'unavailable';

type SearchResultsProps = {
  query: string;
  status: SearchStatus;
  categories: SearchCategory[];
  onResultClick: () => void;
};

type ResultRowProps = {
  url: string;
  title: string;
  query: string;
  // Read before the title, as the page row above is not part of the name of a match.
  context?: string;
  // Grey after the title, as the tab of a match.
  meta?: string;
  // Grey below the title, the page text around the match with its marks.
  excerpt?: string;
  // Grey below the title, as the path of a page.
  description?: string;
  icon: React.ReactNode;
  // Set as a whole, as two padding classes on one row would depend on the order of the generated CSS.
  padding?: string;
  onClick: () => void;
};

const markClass = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-primary [&_mark]:underline';

// A space in place of the emoji keeps the words around it apart, as in `✅PDS`.
const withoutEmoji = (text: string): string =>
  text.replace(/\p{Extended_Pictographic}\uFE0F?/gu, ' ').replace(/ {2,}/g, ' ');

// Pagefind marks the excerpt only, so a title marks the words that start with a searched word itself.
const markTitle = (title: string, query: string): React.ReactNode[] => {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return title
    .split(/(\s+)/)
    .map((word, index) =>
      terms.some((term) => word.toLowerCase().startsWith(term)) ? <mark key={index}>{word}</mark> : word
    );
};

// Shown on the focused row, which Enter opens. Not on hover.
const OpenHint = () => (
  <span
    aria-hidden="true"
    className="ms-auto hidden group-focus-visible:flex items-center gap-2 shrink-0 text-xs text-contrast-medium"
  >
    Open
    <kbd className="grid place-items-center size-5 rounded-sm bg-frosted font-sans">↵</kbd>
  </span>
);

const ResultRow = ({
  url,
  title,
  query,
  context,
  meta,
  description,
  excerpt,
  icon,
  padding = 'px-2 py-2',
  onClick,
}: ResultRowProps) => (
  <DocsLink
    href={toDocsHref(url)}
    onClick={onClick}
    className={`group flex items-center gap-3 ${padding} rounded-md hover:bg-surface focus-visible:bg-surface scroll-my-2 focus-visible:outline outline-focus outline-offset-2`}
  >
    <span aria-hidden="true" className="grid place-items-center shrink-0 size-5 text-sm text-contrast-medium">
      {icon}
    </span>
    <span className={`flex-1 min-w-0 ${markClass}`}>
      <span className="block truncate text-sm">
        {context && <span className="sr-only">{context} </span>}
        {markTitle(withoutEmoji(title), query)}
        {meta && <span className="ms-2 text-xs text-contrast-medium">{meta}</span>}
      </span>
      {description && <span className="block truncate text-xs text-contrast-medium">{description}</span>}
      {excerpt && (
        <span
          className="block truncate text-xs text-contrast-medium"
          dangerouslySetInnerHTML={{ __html: withoutEmoji(excerptFromFirstMatch(excerpt)) }}
        />
      )}
    </span>
    <OpenHint />
  </DocsLink>
);

// More matches of a page are reached on the page itself.
const maxMatchesPerPage = 5;

type Match = { url: string; title: string; tab: string; excerpt: string };

// A match is a section, named with its tab in grey. A tab found without a section is a match itself.
const getMatches = (tabs: SearchTab[]): Match[] =>
  tabs
    .flatMap(({ tab, url, excerpt, sections }): Match[] => {
      // A section named like its tab, as `Usage` in Usage, is the tab itself.
      const named = sections.filter((section) => section.title !== tab);
      if (named.length > 0)
        return named.map((section) => ({ url: section.url, title: section.title, tab, excerpt: section.excerpt }));
      return tab ? [{ url, title: tab, tab: '', excerpt }] : [];
    })
    .slice(0, maxMatchesPerPage);

type PageResultProps = {
  entry: SearchPage;
  query: string;
  // Only these tabs show their matches. None leaves the page a single row.
  openTabs: SearchTab[];
  onClick: () => void;
};

const PageResult = ({ entry: { page, url }, query, openTabs, onClick }: PageResultProps) => {
  const matches = getMatches(openTabs);
  return (
    <li className="flex flex-col gap-0.5">
      {/* Pinned while the matches of its page scroll by, until the next page pushes it out. Above the matches, so they
          slide under it. The top padding keeps its focus ring in view. */}
      <div className="sticky top-0 z-1 pt-1 bg-canvas">
        <ResultRow
          url={url}
          title={page}
          query={query}
          description={toDocsHref(url)}
          icon={<PIcon name="document" size="xs" color="contrast-medium" />}
          onClick={onClick}
        />
      </div>
      {matches.length > 0 && (
        <ul className="flex flex-col gap-0.5">
          {matches.map((match) => (
            <li key={match.url}>
              <ResultRow
                url={match.url}
                title={match.title}
                query={query}
                context={match.tab ? `${page} ${match.tab}` : page}
                meta={match.tab}
                excerpt={match.excerpt}
                icon="#"
                // Indented by padding, not margin, so the hover fills the full width. The icon sits below the page title.
                padding="py-2 ps-10 pe-2"
                onClick={onClick}
              />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};

export const SearchResults = ({ query, status, categories, onResultClick }: SearchResultsProps) => {
  if (!query) {
    return <SearchRecommendations onRecommendationClick={onResultClick} />;
  }
  if (status === 'unavailable') {
    return <p>The search index is not available.</p>;
  }
  if (status === 'done' && categories.length === 0) {
    return <p>No results for “{query}”</p>;
  }

  // A searched tab name, as in "button api", opens that tab on every page. Otherwise only the best page opens, with all
  // its tabs.
  const isTabSearched = categories.some(({ pages }) =>
    pages.some(({ tabs }) => tabs.some(({ byTabName }) => byTabName))
  );
  const getOpenTabs = ({ tabs }: SearchPage, isBestPage: boolean): SearchTab[] => {
    if (isTabSearched) return tabs.filter(({ byTabName }) => byTabName);
    return isBestPage ? tabs : [];
  };

  return (
    <div className="h-full flex flex-col gap-fluid-sm">
      {categories.map(({ category, pages }, categoryIndex) => (
        <div key={category}>
          <h3 className="mb-1 px-2 text-xs text-contrast-medium">{category}</h3>
          <ol className="flex flex-col gap-1">
            {pages.map((entry, pageIndex) => (
              <PageResult
                key={entry.page}
                entry={entry}
                query={query}
                openTabs={getOpenTabs(entry, categoryIndex === 0 && pageIndex === 0)}
                onClick={onResultClick}
              />
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
};
