import type { InputSearchInputEventDetail } from '@porsche-design-system/components-react';
import { PInputSearch } from '@porsche-design-system/components-react/ssr';
import { forwardRef, useLayoutEffect, useState } from 'react';

type SearchInputProps = {
  isSearchOpen: boolean;
  onQueryChange: (query: string) => void;
  onType: (query: string) => void;
  onKeyDown: React.KeyboardEventHandler<HTMLElement>;
  isSearching: boolean;
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ isSearchOpen, onQueryChange, onType, onKeyDown, isSearching }, ref) => {
    const [inputValue, setInputValue] = useState('');

    // A layout effect clears before the opened dialog is painted, so the old text never shows for a frame.
    useLayoutEffect(() => {
      if (isSearchOpen) {
        setInputValue('');
      } else {
        // A delayed query that fires after the close would search the old text again.
        clearTimeout(timerId);
      }
    }, [isSearchOpen]);

    function setQuery(newQuery: string) {
      setInputValue(newQuery);
      onType(newQuery.trim());

      if (timerId) {
        clearTimeout(timerId);
      }

      timerId = setTimeout(() => onQueryChange(newQuery.trim()), timeout);
    }

    return (
      // Enter submits the form, which would load the page again.
      <form action="" role="search" noValidate={true} onSubmit={(event) => event.preventDefault()}>
        <PInputSearch
          clear={true}
          compact={true}
          indicator={true}
          name="search-input"
          label="Search"
          hideLabel={true}
          ref={ref}
          autoComplete="off"
          placeholder="What are you looking for?"
          value={inputValue}
          onKeyDown={onKeyDown}
          onInput={(event) => {
            setQuery(((event as CustomEvent<InputSearchInputEventDetail>).detail.target as HTMLInputElement).value);
          }}
        ></PInputSearch>
        <span hidden={!isSearching}>Searching…</span>
      </form>
    );
  }
);

const timeout = 400;
let timerId: NodeJS.Timeout | undefined;
