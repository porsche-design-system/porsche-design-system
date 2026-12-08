import type { InputSearchInputEventDetail } from '@porsche-design-system/components-react';
import { PButtonPure, PIcon, PInputSearch } from '@porsche-design-system/components-react/ssr';
import { forwardRef, useLayoutEffect, useState } from 'react';

type SearchInputProps = {
  isSearchOpen: boolean;
  onQueryChange: (query: string) => void;
  onType: (query: string) => void;
  onKeyDown: React.KeyboardEventHandler<HTMLElement>;
  onDismiss: () => void;
  isSearching: boolean;
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ isSearchOpen, onQueryChange, onType, onKeyDown, onDismiss, isSearching }, ref) => {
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
        >
          {/* Mouse and keyboard close with Escape or the backdrop. Touch has neither, so there a back arrow takes the
              search icon's place, which keeps the clear button at the end the only cross. */}
          <PIcon
            slot="start"
            className="pointer-coarse:hidden"
            name="search"
            color="contrast-medium"
            aria-hidden="true"
          />
          <PButtonPure
            slot="start"
            className="hidden pointer-coarse:block [padding:var(--ref-p-input-slotted-padding)] [margin:var(--ref-p-input-slotted-margin)]"
            type="button"
            icon="arrow-left"
            hideLabel={true}
            onClick={onDismiss}
          >
            Close search
          </PButtonPure>
          <span slot="end" aria-hidden="true" className="flex pointer-coarse:hidden">
            {/* Trims the line box to the x-height, so the lowercase letters sit in the middle. */}
            <kbd className="inline-grid place-items-center h-6 px-2 pb-px rounded-md border border-contrast-lower font-sans text-xs leading-none [text-box:trim-both_ex_alphabetic] text-contrast-medium">
              esc
            </kbd>
          </span>
        </PInputSearch>
        <span className="sr-only" hidden={!isSearching}>
          Searching…
        </span>
      </form>
    );
  }
);

const timeout = 400;
let timerId: NodeJS.Timeout | undefined;
