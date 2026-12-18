'use client';

import type { TabsBarUpdateEventDetail } from '@porsche-design-system/components-react';
import { PHeading, PModal, PSpinner, PTabsBar } from '@porsche-design-system/components-react/ssr';
import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  groupSearchResults,
  pageNameFirstInCategory,
  type SearchCategory,
  tabNameFirstInPage,
} from '@/components/search/groupSearchResults';
import { SearchInput } from '@/components/search/SearchInput';
import { SearchResults, type SearchStatus } from '@/components/search/SearchResults';
import { loadPagefind, searchPagefind } from '@/lib/pagefind/client';
import { sitemap } from '@/sitemap';

const categoryNames = Object.values(sitemap).map(({ name }) => name);

type SearchProps = {
  isSearchOpen: boolean;
  onDismissSearch: () => void;
};

export const Search = ({ isSearchOpen, onDismissSearch }: SearchProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [typedQuery, setTypedQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [categories, setCategories] = useState<SearchCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const resultsRef = useRef<HTMLDivElement | null>(null);
  // The text and category the search has taken up. They trail a new text or category by one render.
  const [startedSearch, setStartedSearch] = useState<{ query: string; category?: string }>({ query: '' });
  const isSearchStarted = startedSearch.query === query && startedSearch.category === category;

  // A layout effect clears before the opened dialog is painted, so the old content never shows for a frame.
  useLayoutEffect(() => {
    if (isSearchOpen) {
      // Only warms the cache. A search after a failed load starts a new load.
      loadPagefind().catch(() => undefined);
      // Cleared on open and not on close, so the dialog keeps its content while it fades out.
      setQuery('');
      setTypedQuery('');
      setCategory(undefined);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isSearchOpen]);

  // Without its dismiss button p-modal ignores Escape, so the search closes itself from the input, a tab or a row.
  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    // A filled search input would clear its text on the first Escape and close only on the second.
    event.preventDefault();
    onDismissSearch();
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    // Enter on the slotted Cancel button and on the field's clear button passes here too.
    // The input and the clear button sit in the shadow root, so only the composed path tells them apart.
    if (event.nativeEvent.isComposing || !(event.nativeEvent.composedPath()[0] instanceof HTMLInputElement)) return;

    if (
      event.key === 'Enter' &&
      query &&
      isSearchStarted &&
      status === 'done' &&
      inputRef.current?.value.trim() === query
    ) {
      // Until the search for the typed text has finished, the rows on screen belong to an older text.
      resultsRef.current?.querySelector('a')?.click();
    }
  };

  useEffect(() => {
    setStartedSearch({ query, category });
    if (!query) {
      setStatus('idle');
      setSearchedQuery('');
      setCategories([]);
      setTotal(0);
      setCategoryCounts({});
      return;
    }

    let isCurrent = true;
    setStatus('searching');
    searchPagefind(query, category)
      .then((found) => {
        if (isCurrent) {
          setCategories(pageNameFirstInCategory(tabNameFirstInPage(groupSearchResults(found.items))));
          setTotal(found.total);
          setCategoryCounts(found.categoryCounts);
          setSearchedQuery(query);
          setStatus('done');
        }
      })
      .catch(() => {
        if (isCurrent) setStatus('unavailable');
      });
    return () => {
      isCurrent = false;
    };
  }, [query, category]);

  // The results area stays mounted, so a new result set would open at the scroll position of the last one.
  useLayoutEffect(() => {
    resultsRef.current?.scrollTo({ top: 0 });
  }, [categories]);

  // The rows on screen belong to an older text or category until the search for the current ones has finished.
  const areResultsStale = status === 'searching' || typedQuery !== query || (!!query && !isSearchStarted);
  // Keeps the last count while a new search runs, so it does not flicker.
  const hasCount = !!query && total > 0 && status !== 'unavailable';
  // The first tab searches every category. A category without results has no tab, unless it is the chosen one, so a
  // new text never switches the category by itself. The counts change once a search has finished, not while typing.
  const filterNames = ['All', ...categoryNames.filter((name) => (categoryCounts[name] ?? 0) > 0 || name === category)];
  // Told to screen readers once a search has finished. It names the text, so a new text with the same count is told too.
  const announcement =
    !searchedQuery || status === 'unavailable'
      ? ''
      : total > 0
        ? `${total} ${total === 1 ? 'result' : 'results'} for ${searchedQuery}`
        : `No results for “${searchedQuery}”`;

  return (
    <PModal
      className="[--p-modal-spacing-top:10vh] [--p-modal-spacing-bottom:10vh] [--p-modal-width:clamp(276px,45.25vw+131px,640px)]"
      open={isSearchOpen}
      // The search field has its own clear button, so a close button beside it would read as a second one. Escape and
      // the backdrop close it, and on touch the Cancel button at the end of the field does.
      dismissButton={false}
      onDismiss={onDismissSearch}
      onKeyDown={onDialogKeyDown}
      aria={{ 'aria-label': 'Search' }}
    >
      {/* The dialog keeps one height so the input does not move, and only the results scroll.
          A low window has no room for that, so there the whole modal scrolls. */}
      {/* The search sits closer to the dialog's edges than p-modal pads it, and p-modal has no setting for its padding.
          Its read-only --ref-p-modal-* variables are documented for content that reaches into the padding, so the
          margins pull the content out to fluid-md, and the heights grow by the bottom margin. */}
      <div className="flex flex-col gap-fluid-sm mx-[calc(var(--spacing-fluid-md)_-_var(--ref-p-modal-px))] mb-[calc(var(--spacing-fluid-md)_-_var(--ref-p-modal-pb))] min-h-[calc(100dvh_-_20vh_-_var(--ref-p-modal-pt)_-_var(--spacing-fluid-md))] [@media(min-height:40rem)]:h-[calc(100dvh_-_20vh_-_var(--ref-p-modal-pt)_-_var(--spacing-fluid-md))]">
        {/* Seen as a search by its field already, and kept for screen readers so the result headings below follow an h2. */}
        <PHeading size="md" tag="h2" className="sr-only">
          Search
        </PHeading>
        <SearchInput
          ref={inputRef}
          isSearchOpen={isSearchOpen}
          onQueryChange={setQuery}
          onType={setTypedQuery}
          onKeyDown={onInputKeyDown}
          onDismiss={onDismissSearch}
          // A new category searches the same text again, which is no progress the reader is waiting for.
          isSearching={status === 'searching' && query !== searchedQuery}
        />
        {query && (
          <PTabsBar
            compact={true}
            activeTabIndex={category ? filterNames.indexOf(category) : 0}
            aria={{ 'aria-label': 'Filter by category' }}
            onUpdate={(event) => {
              const { activeTabIndex } = (event as CustomEvent<TabsBarUpdateEventDetail>).detail;
              setCategory(activeTabIndex ? filterNames[activeTabIndex] : undefined);
            }}
          >
            {filterNames.map((name, index) => (
              <button key={name} id={`search-filter-${index}`} type="button" aria-controls="search-results">
                {name}
              </button>
            ))}
          </PTabsBar>
        )}
        {/* The padding keeps a row's focus ring from being cut off at the edge of the scroll area. There is none on top,
            where a row scrolling by would show above the pinned page row. */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          {/* Positioned, so a row's text for screen readers scrolls and is cut off with its row. The scroll padding keeps
              a row focused by Shift+Tab below the pinned page row. */}
          <div
            ref={resultsRef}
            id="search-results"
            className="relative flex-1 min-h-0 overflow-y-auto px-1 pb-1 -mx-1 -mb-1 scroll-pt-17"
            inert={areResultsStale}
            aria-busy={areResultsStale}
            {...(query && {
              role: 'tabpanel',
              'aria-labelledby': `search-filter-${category ? filterNames.indexOf(category) : 0}`,
            })}
          >
            <SearchResults query={query} status={status} categories={categories} onResultClick={onDismissSearch} />
          </div>
          {status === 'searching' && (
            // Fades in late, so a quick search never shows it.
            <div className="absolute inset-0 grid place-items-center pointer-events-none transition-opacity duration-200 delay-300 starting:opacity-0">
              <PSpinner size="small" aria={{ 'aria-label': 'Searching' }} />
            </div>
          )}
        </div>
        <div
          className={`flex items-start gap-fluid-sm text-xs text-contrast-medium ${hasCount ? '' : 'pointer-coarse:hidden'}`}
        >
          <p className="flex flex-wrap gap-x-fluid-sm gap-y-1 pointer-coarse:hidden [&_kbd]:inline-grid [&_kbd]:place-items-center [&_kbd]:min-w-5 [&_kbd]:h-5 [&_kbd]:px-1 [&_kbd]:me-1 [&_kbd]:rounded-sm [&_kbd]:bg-frosted [&_kbd]:font-sans">
            <span>
              <kbd>↵</kbd>
              to open
            </span>
          </p>
          {hasCount && (
            <p className="ms-auto shrink-0 leading-5">
              {total} {total === 1 ? 'result' : 'results'}
            </p>
          )}
        </div>
        {/* Always in the page, as a screen reader is told only a change of the text. Outside the results, which are
            inert while a search runs. */}
        <p id="search-status" className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
      </div>
    </PModal>
  );
};
