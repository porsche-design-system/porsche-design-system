import type { InputSearchInputEventDetail } from '@porsche-design-system/components-react';
import { PInputSearch } from '@porsche-design-system/components-react/ssr';
import { forwardRef, useState } from 'react';

type SearchInputProps = {
  onQueryChange: (query: string) => void;
  onKeyDown: React.KeyboardEventHandler<HTMLElement>;
  isSearching: boolean;
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ onQueryChange, onKeyDown, isSearching }, ref) => {
    const [inputValue, setInputValue] = useState('');

    function setQuery(newQuery: string) {
      setInputValue(newQuery);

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
