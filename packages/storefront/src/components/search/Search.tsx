'use client';

import { PButton, PHeading, PModal, PScroller } from '@porsche-design-system/components-react/ssr';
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
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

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
    } else {
      setActiveIndex(-1);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const links = resultsRef.current?.querySelectorAll('a') ?? [];
    for (const link of links) {
      link.removeAttribute('data-active');
    }
    links[activeIndex]?.setAttribute('data-active', '');
    links[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  // The focus stays in the input, so the keys move a mark over the links instead of the focus.
  const onInputKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing) return;
    const links = resultsRef.current?.querySelectorAll('a') ?? [];

    if (event.key === 'Escape') {
      // A filled search input would clear its text on the first Escape and close only on the second.
      event.preventDefault();
      onDismissSearch();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, links.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, -1));
    } else if (event.key === 'Enter' && status !== 'searching' && inputRef.current?.value.trim() === query) {
      // Until the search for the typed text has finished, the rows on screen belong to an older text.
      links[activeIndex]?.click();
    }
  };

  useEffect(() => {
    setActiveIndex(-1);
    if (!query) {
      setStatus('idle');
      setSearchedQuery('');
      setCategories([]);
      setTotal(0);
      return;
    }

    let isCurrent = true;
    setStatus('searching');
    searchPagefind(query, category)
      .then((found) => {
        if (isCurrent) {
          setCategories(pageNameFirstInCategory(tabNameFirstInPage(groupSearchResults(found.items))));
          setTotal(found.total);
          setSearchedQuery(query);
          setStatus('done');
          setActiveIndex(-1);
        }
      })
      .catch(() => {
        if (isCurrent) setStatus('unavailable');
      });
    return () => {
      isCurrent = false;
    };
  }, [query, category]);

  // The rows on screen belong to an older text or category until the search for the current ones has finished.
  const areResultsStale = status === 'searching' || typedQuery !== query;

  return (
    <PModal
      className="[--p-modal-spacing-top:10vh] [--p-modal-spacing-bottom:10vh] [--p-modal-width:clamp(276px,45.25vw+131px,640px)]"
      open={isSearchOpen}
      onDismiss={onDismissSearch}
      aria={{ 'aria-label': 'Search' }}
    >
      {/* The dialog keeps one height so the input does not move, and only the results scroll.
          A low window has no room for that, so there the whole modal scrolls. */}
      <div className="flex flex-col gap-fluid-sm min-h-[calc(100dvh_-_20vh_-_var(--ref-p-modal-pt)_-_var(--ref-p-modal-pb))] [@media(min-height:40rem)]:h-[calc(100dvh_-_20vh_-_var(--ref-p-modal-pt)_-_var(--ref-p-modal-pb))]">
        <PHeading size="md" tag="h2">
          Search
        </PHeading>
        <SearchInput
          ref={inputRef}
          isSearchOpen={isSearchOpen}
          onQueryChange={setQuery}
          onType={setTypedQuery}
          onKeyDown={onInputKeyDown}
          // A new category searches the same text again, which is no progress the reader is waiting for.
          isSearching={status === 'searching' && query !== searchedQuery}
        />
        {query && (
          <div role="group" aria-label="Filter by category">
            <PScroller compact>
              {categoryNames.map((name) => (
                <PButton
                  key={name}
                  variant={name === category ? 'primary' : 'secondary'}
                  // Forced colors give every variant the same look, so the icon marks the chosen category there.
                  icon={name === category ? 'check' : 'none'}
                  compact
                  aria={{ 'aria-pressed': name === category }}
                  onClick={() => setCategory(name === category ? undefined : name)}
                >
                  {name}
                </PButton>
              ))}
            </PScroller>
          </div>
        )}
        {/* The padding keeps a row's focus ring from being cut off at the edge of the scroll area. */}
        <div
          ref={resultsRef}
          className="flex-1 min-h-0 overflow-y-auto p-1 -m-1"
          inert={areResultsStale}
          aria-busy={areResultsStale}
        >
          <SearchResults
            query={query}
            status={status}
            categories={categories}
            total={total}
            onResultClick={onDismissSearch}
          />
        </div>
      </div>
    </PModal>
  );
};
