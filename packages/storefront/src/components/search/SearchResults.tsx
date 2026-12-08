import { PHeading } from '@porsche-design-system/components-react/ssr';
import type React from 'react';
import { DocsLink } from '@/components/common/DocsLink';
import { excerptFromFirstMatch, type SearchCategory, toDocsHref } from '@/components/search/groupSearchResults';
import type { PagefindSubResult } from '@/lib/pagefind/client';
import { SearchRecommendations } from './SearchRecommendations';

export type SearchStatus = 'idle' | 'searching' | 'done' | 'unavailable';

type SearchResultsProps = {
  query: string;
  status: SearchStatus;
  categories: SearchCategory[];
  onResultClick: () => void;
};

type ResultLinkProps = {
  id: string;
  url: string;
  title: string;
  query: string;
  excerpt?: string;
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

const ResultLink = ({ id, url, title, query, excerpt, onClick }: ResultLinkProps) => (
  <DocsLink
    href={toDocsHref(url)}
    onClick={onClick}
    className="group flex items-center gap-3 p-2 pe-4 rounded-md hover:bg-surface scroll-my-2 focus-visible:outline outline-focus outline-offset-2"
    aria-labelledby={`${id}-title`}
    aria-describedby={excerpt ? `${id}-excerpt` : undefined}
  >
    {/* As high as a title with its excerpt, so the padding around it is the same on every side of every row. */}
    <span aria-hidden="true" className="grid place-items-center shrink-0 size-12 rounded-sm bg-frosted text-sm">
      #
    </span>
    <span className={`flex-1 min-w-0 ${markClass}`}>
      <span id={`${id}-title`} className="block text-sm">
        {markTitle(withoutEmoji(title), query)}
      </span>
      {excerpt && (
        <span
          id={`${id}-excerpt`}
          className="block text-xs text-contrast-medium truncate"
          dangerouslySetInnerHTML={{ __html: withoutEmoji(excerptFromFirstMatch(excerpt)) }}
        />
      )}
    </span>
    <OpenHint />
  </DocsLink>
);

type SectionListProps = { id: string; sections: PagefindSubResult[]; query: string; onClick: () => void };

const SectionList = ({ id, sections, query, onClick }: SectionListProps) =>
  sections.map(({ title, url, excerpt }, index) => (
    <li key={url}>
      <ResultLink
        id={`${id}-section-${index}`}
        url={url}
        title={title}
        query={query}
        excerpt={excerpt}
        onClick={onClick}
      />
    </li>
  ));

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

  return (
    <div className="h-full flex flex-col gap-fluid-sm">
      {categories.map(({ category, pages }, categoryIndex) => (
        <div key={category}>
          <PHeading size="sm" tag="h3" className="mb-fluid-xs">
            {category}
          </PHeading>
          <ol className="flex flex-col gap-fluid-sm">
            {pages.map(({ page, url, tabs }, pageIndex) => {
              const id = `search-result-${categoryIndex}-${pageIndex}`;
              // A page without tabs has one entry with an empty tab name, shown inside the page row.
              const pageEntry = tabs.find(({ tab }) => !tab);
              const namedTabs = tabs.filter(({ tab }) => tab);
              return (
                <li key={page}>
                  <ol className="flex flex-col gap-1">
                    <li>
                      <ResultLink
                        id={id}
                        url={url}
                        title={page}
                        query={query}
                        excerpt={pageEntry?.excerpt}
                        onClick={onResultClick}
                      />
                    </li>
                    {pageEntry && (
                      <SectionList id={id} sections={pageEntry.sections} query={query} onClick={onResultClick} />
                    )}
                  </ol>
                  {namedTabs.map((entry, tabIndex) => (
                    <div className="mt-3" key={entry.url}>
                      <h4 className="mb-1 text-sm">{entry.tab}</h4>
                      <ol className="flex flex-col gap-1">
                        <li>
                          <ResultLink
                            id={`${id}-tab-${tabIndex}`}
                            url={entry.url}
                            title={entry.tab}
                            query={query}
                            excerpt={entry.excerpt}
                            onClick={onResultClick}
                          />
                        </li>
                        <SectionList
                          id={`${id}-tab-${tabIndex}`}
                          sections={entry.sections}
                          query={query}
                          onClick={onResultClick}
                        />
                      </ol>
                    </div>
                  ))}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
};
