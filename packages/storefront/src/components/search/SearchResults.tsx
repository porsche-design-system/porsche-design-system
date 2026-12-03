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
  total: number;
  onResultClick: () => void;
};

type ResultLinkProps = { id: string; url: string; title: React.ReactNode; excerpt?: string; onClick: () => void };

const ResultLink = ({ id, url, title, excerpt, onClick }: ResultLinkProps) => (
  <DocsLink
    href={toDocsHref(url)}
    onClick={onClick}
    className="block px-3 py-3 in-[.search-section]:py-2 rounded-md border border-contrast-low hover:bg-surface data-active:bg-surface data-active:border-contrast-high forced-colors:data-active:outline-2 scroll-my-2 focus-visible:outline outline-focus outline-offset-2"
    aria-labelledby={`${id}-title`}
    aria-describedby={excerpt ? `${id}-excerpt` : undefined}
  >
    <p id={`${id}-title`} className="text-sm in-[.search-section]:text-xs font-semibold">
      {title}
    </p>
    {excerpt && (
      <p
        id={`${id}-excerpt`}
        className="text-xs text-contrast-medium truncate [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-primary"
        dangerouslySetInnerHTML={{ __html: excerptFromFirstMatch(excerpt) }}
      />
    )}
  </DocsLink>
);

type SectionListProps = { id: string; sections: PagefindSubResult[]; onClick: () => void };

const SectionList = ({ id, sections, onClick }: SectionListProps) =>
  sections.length > 0 && (
    <ol className="flex flex-col gap-2 mt-2 ms-3">
      {sections.map(({ title, url, excerpt }, index) => (
        <li className="search-section" key={index}>
          <ResultLink
            id={`${id}-section-${index}`}
            url={url}
            title={
              <>
                <span className="text-contrast-medium">#</span> {title}
              </>
            }
            excerpt={excerpt}
            onClick={onClick}
          />
        </li>
      ))}
    </ol>
  );

export const SearchResults = ({ query, status, categories, total, onResultClick }: SearchResultsProps) => {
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
      {status === 'done' && (
        <p className="text-xs text-contrast-medium">
          {total} {total === 1 ? 'result' : 'results'} for {query}
        </p>
      )}
      {categories.map(({ category, pages }, categoryIndex) => (
        <div key={category}>
          <PHeading size="sm" tag="h3" className="mb-fluid-xs">
            {category}
          </PHeading>
          <ol className="flex flex-col gap-2">
            {pages.map(({ page, url, tabs }, pageIndex) => {
              const id = `search-result-${categoryIndex}-${pageIndex}`;
              // A page without tabs has one entry with an empty tab name, shown inside the page row.
              const pageEntry = tabs.find(({ tab }) => !tab);
              const namedTabs = tabs.filter(({ tab }) => tab);
              return (
                <li className="search-page" key={page}>
                  <ResultLink id={id} url={url} title={page} excerpt={pageEntry?.excerpt} onClick={onResultClick} />
                  {pageEntry && <SectionList id={id} sections={pageEntry.sections} onClick={onResultClick} />}
                  {namedTabs.length > 0 && (
                    <ol className="flex flex-col gap-2 mt-2 ms-3">
                      {namedTabs.map((entry, tabIndex) => (
                        <li className="search-tab" key={entry.url}>
                          <ResultLink
                            id={`${id}-tab-${tabIndex}`}
                            url={entry.url}
                            title={entry.tab}
                            excerpt={entry.excerpt}
                            onClick={onResultClick}
                          />
                          <SectionList id={`${id}-tab-${tabIndex}`} sections={entry.sections} onClick={onResultClick} />
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
};
