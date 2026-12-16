import { PIcon } from '@porsche-design-system/components-react/ssr';
import type React from 'react';
import { useId } from 'react';
import { DocsLink } from '@/components/common/DocsLink';
import {
  excerptFromFirstMatch,
  type SearchCategory,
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
  // Read before the title, as the row of the tab above is not part of the name of a match.
  context?: string;
  // Grey after the title, as the tab of a page.
  meta?: string;
  // Grey below the title, the page text around the match with its marks.
  excerpt?: string;
  // Grey below the title, as the path of a tab. An excerpt takes its place.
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
}: ResultRowProps) => {
  const id = useId();
  return (
    <DocsLink
      href={toDocsHref(url)}
      onClick={onClick}
      // Named by its first line alone, as the whole row is too long a name. The text around the match describes it.
      aria-labelledby={`${id}-title`}
      aria-describedby={excerpt ? `${id}-excerpt` : undefined}
      className={`group flex items-center gap-3 ${padding} rounded-md hover:bg-surface focus-visible:bg-surface scroll-my-2 focus-visible:outline outline-focus outline-offset-2`}
    >
      <span aria-hidden="true" className="grid place-items-center shrink-0 size-5 text-sm text-contrast-medium">
        {icon}
      </span>
      <span className={`flex-1 min-w-0 ${markClass}`}>
        <span id={`${id}-title`} className="block truncate text-sm">
          {context && <span className="sr-only">{context} </span>}
          {markTitle(withoutEmoji(title), query)}
          {/* The space keeps the title and the tab apart when the row is read out. It is 3.61 px wide, so the margin
              fills the gap up to 8 px. */}
          {meta && (
            <>
              {' '}
              <span className="ms-[4.39px] text-xs text-contrast-medium">{meta}</span>
            </>
          )}
        </span>
        {description && !excerpt && <span className="block truncate text-xs text-contrast-medium">{description}</span>}
        {excerpt && (
          <span
            id={`${id}-excerpt`}
            className="block truncate text-xs text-contrast-medium"
            dangerouslySetInnerHTML={{ __html: withoutEmoji(excerptFromFirstMatch(excerpt)) }}
          />
        )}
      </span>
      <OpenHint />
    </DocsLink>
  );
};

type TabResultProps = { page: string; entry: SearchTab; query: string; onClick: () => void };

// A tab is a row named with its page and, in grey, itself. It lists every section Pagefind returned for it. A page
// without tabs is one such row. The page itself has no row, as its address only leads on to its first tab.
const TabResult = ({ page, entry: { tab, url, excerpt, sections }, query, onClick }: TabResultProps) => {
  const name = tab ? `${page} ${tab}` : page;
  return (
    // The gap is as wide as a focus ring, as the pinned box would paint over the ring of the first match.
    <li className="flex flex-col gap-1">
      {/* Pinned while the matches of its tab scroll by, until the next tab pushes it out. Above the matches, so they
          slide under it. The top padding keeps its focus ring in view. */}
      <div className="sticky top-0 z-1 pt-1 bg-canvas">
        <ResultRow
          url={url}
          title={page}
          meta={tab}
          query={query}
          description={toDocsHref(url)}
          // Found in its top text only, a tab has no match to list, so its own row shows that text.
          excerpt={sections.length === 0 ? excerpt : ''}
          icon={<PIcon name="document" size="xs" color="contrast-medium" />}
          onClick={onClick}
        />
      </div>
      {sections.length > 0 && (
        <ul className="flex flex-col gap-0.5">
          {sections.map((section) => (
            <li key={section.url}>
              <ResultRow
                url={section.url}
                title={section.title}
                query={query}
                // A section named like its tab, as `Usage` in Usage, would be read with the name twice.
                context={section.title === tab ? page : name}
                excerpt={section.excerpt}
                icon="#"
                // Indented by padding, not margin, so the hover fills the full width. The icon sits below the tab's title.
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

  return (
    // No fixed height, as the bottom padding of the scroll area comes after this box and not after rows that overflow it.
    <div className="flex flex-col gap-fluid-sm">
      {categories.map(({ category, pages }) => (
        <div key={category}>
          <h3 className="mb-1 px-2 text-xs text-contrast-medium">{category}</h3>
          <ol className="flex flex-col gap-1">
            {pages.flatMap(({ page, tabs }) =>
              tabs.map((entry) => (
                <TabResult key={entry.url} page={page} entry={entry} query={query} onClick={onResultClick} />
              ))
            )}
          </ol>
        </div>
      ))}
    </div>
  );
};
