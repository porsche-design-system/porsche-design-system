import { PIcon } from '@porsche-design-system/components-react/ssr';
import type React from 'react';
import { DocsLink } from '@/components/common/DocsLink';
import {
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
  // TODO(search-variant) PREVIEW ONLY, remove before merge: frames each page with its matches.
  isOutlined?: boolean;
};

type ResultRowProps = {
  url: string;
  title: string;
  query: string;
  // Read before the title, as the page row above is not part of the name of a match.
  context?: string;
  // Grey after the title, as the tab of a match.
  meta?: string;
  // Grey below the title, as the path of a page.
  description?: string;
  icon: React.ReactNode;
  // Set as a whole, as two padding classes on one row would depend on the order of the generated CSS.
  padding?: string;
  onClick: () => void;
};

const markClass = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-primary';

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
    </span>
    <OpenHint />
  </DocsLink>
);

// More matches of a page are reached on the page itself.
const maxMatchesPerPage = 5;

type Match = { url: string; title: string; tab: string };

// A match is a section, named with its tab in grey. A tab found without a section is a match itself.
const getMatches = (tabs: SearchTab[]): Match[] =>
  tabs
    .flatMap(({ tab, url, sections }): Match[] => {
      // A section named like its tab, as `Usage` in Usage, is the tab itself.
      const named = sections.filter((section) => section.title !== tab);
      if (named.length > 0) return named.map((section) => ({ url: section.url, title: section.title, tab }));
      return tab ? [{ url, title: tab, tab: '' }] : [];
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
      <ResultRow
        url={url}
        title={page}
        query={query}
        description={toDocsHref(url)}
        icon={<PIcon name="document" size="xs" color="contrast-medium" />}
        onClick={onClick}
      />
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

// TODO(search-variant) PREVIEW ONLY, remove before merge: the framed card of the Outline switch, with its own rows.
type CardRowProps = {
  url: string;
  title: string;
  query: string;
  context?: string;
  icon?: React.ReactNode;
  padding?: string;
  titleClassName?: string;
  onClick: () => void;
};

const CardRow = ({
  url,
  title,
  query,
  context,
  icon,
  padding = 'px-3 py-2',
  titleClassName = '',
  onClick,
}: CardRowProps) => (
  <DocsLink
    href={toDocsHref(url)}
    onClick={onClick}
    className={`group flex items-center gap-3 ${padding} rounded-md hover:bg-surface focus-visible:bg-surface scroll-my-2 focus-visible:outline outline-focus outline-offset-2`}
  >
    {icon && (
      <span aria-hidden="true" className="grid place-items-center shrink-0">
        {icon}
      </span>
    )}
    <span className={`flex-1 min-w-0 truncate text-sm ${markClass} ${titleClassName}`}>
      {context && <span className="sr-only">{context} </span>}
      {markTitle(withoutEmoji(title), query)}
    </span>
    <OpenHint />
    <PIcon
      className="group-focus-visible:hidden"
      name="arrow-head-right"
      size="xs"
      color="contrast-medium"
      aria-hidden="true"
    />
  </DocsLink>
);

// More sections of a tab are reached through the tab's own row.
const maxSectionsPerTab = 3;

const PageCard = ({ entry: { page, url }, query, openTabs, onClick }: PageResultProps) => (
  <li className="flex flex-col gap-0.5 p-1 rounded-lg border border-contrast-lower">
    <CardRow
      url={url}
      title={page}
      query={query}
      icon={<span className="grid place-items-center size-8 rounded-md bg-frosted-soft">#</span>}
      padding="p-1 pe-3"
      onClick={onClick}
    />
    {openTabs.length > 0 && (
      <ul className="flex flex-col gap-0.5">
        {openTabs.flatMap(({ tab, url: tabUrl, sections }) => [
          ...(tab
            ? [
                <li key={tabUrl}>
                  <CardRow
                    url={tabUrl}
                    title={tab}
                    query={query}
                    context={page}
                    titleClassName="font-semibold"
                    onClick={onClick}
                  />
                </li>,
              ]
            : []),
          ...sections
            // A section named like its tab, as `Usage` in Usage, would repeat the tab's row.
            .filter((section) => section.title !== tab)
            .slice(0, maxSectionsPerTab)
            .map((section) => (
              <li key={section.url}>
                <CardRow
                  url={section.url}
                  title={section.title}
                  query={query}
                  context={tab ? `${page} ${tab}` : page}
                  icon={<span className="w-6 text-contrast-medium">↳</span>}
                  padding="py-2 ps-5 pe-3"
                  onClick={onClick}
                />
              </li>
            )),
        ])}
      </ul>
    )}
  </li>
);

export const SearchResults = ({ query, status, categories, onResultClick, isOutlined = false }: SearchResultsProps) => {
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
          <h3 className={isOutlined ? 'mb-2 text-sm' : 'mb-1 px-2 text-xs text-contrast-medium'}>{category}</h3>
          <ol className={`flex flex-col ${isOutlined ? 'gap-2' : 'gap-1'}`}>
            {pages.map((entry, pageIndex) => {
              const Result = isOutlined ? PageCard : PageResult;
              return (
                <Result
                  key={entry.page}
                  entry={entry}
                  query={query}
                  openTabs={getOpenTabs(entry, categoryIndex === 0 && pageIndex === 0)}
                  onClick={onResultClick}
                />
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
};
