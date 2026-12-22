'use client';

import {
  type CanvasSidebarStartUpdateEventDetail,
  componentsReady,
  PBanner,
  PButton,
  PCanvas,
  PHeading,
  PIcon,
  PLink,
  PLinkPure,
} from '@porsche-design-system/components-react/ssr';
import type { ColorScheme } from '@porsche-design-system/shared';
import { breakpointMd } from '@porsche-design-system/tokens';
import { usePathname } from 'next/navigation';
import { type PropsWithChildren, useEffect, useRef, useState } from 'react';
import { DirectionSelect } from '@/components/common/DirectionSelect';
import { DocsLink } from '@/components/common/DocsLink';
import { Navigation } from '@/components/common/Navigation';
import { TextZoomSelect } from '@/components/common/TextZoomSelect';
import { ThemeSelect } from '@/components/common/ThemeSelect';
import { Search } from '@/components/search/Search';
import { useDirection } from '@/hooks/useDirection';
import { useFocusMainContentOnRouteChange } from '@/hooks/useFocusMainContentOnRouteChange';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useStorefrontColorScheme } from '@/hooks/useStorefrontColorScheme';
import { useStorefrontVersion } from '@/hooks/useStorefrontVersion';
import { useTextZoom } from '@/hooks/useTextZoom';
import type { StorefrontDirection } from '@/models/dir';
import type { StorefrontTextZoom } from '@/models/textZoom';
import { withBasePath } from '@/utils/getBasePath';

declare global {
  interface Window {
    componentsReady: typeof componentsReady;
  }
}

if (global?.window) {
  window.componentsReady = componentsReady; // for testing
}

export const Canvas = ({ children }: PropsWithChildren) => {
  const { pdsVersion, isOutdatedVersionBannerOpen, setIsIsOutdatedVersionBannerOpen } = useStorefrontVersion();
  const { storefrontColorScheme, setStorefrontColorScheme } = useStorefrontColorScheme();
  const { storefrontDirection, setStorefrontDirection } = useDirection();
  const { storefrontTextZoom, setStorefrontTextZoom } = useTextZoom();
  const pathname = usePathname();
  useFocusMainContentOnRouteChange();
  const [isSidebarStartOpen, setIsSidebarStartOpen] = useState(false);
  const [isSidebarEndOpen, setIsSidebarEndOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false);
  // The keys as shown on the button, and as named to screen readers by aria-keyshortcuts.
  const [searchShortcut, setSearchShortcut] = useState<{ keys: string; aria: string }>();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  // the breakpoint at which p-canvas switches between its narrow and its desktop layout
  const isDesktop = useMediaQuery(`(min-width: ${breakpointMd}px)`);

  const onSidebarStartUpdate = (e: CustomEvent<CanvasSidebarStartUpdateEventDetail>) => {
    setIsSidebarStartOpen(e.detail.open);
  };
  const onSidebarEndToggle = () => {
    setIsSidebarEndOpen((isOpen) => !isOpen);
  };
  const onSidebarEndDismiss = () => {
    setIsSidebarEndOpen(false);
  };

  const onOpenSearch = () => {
    setIsSearchModalOpen(true);
    // Small timeout is needed after opening for the input to be focusable
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);
  };
  const onDismissSearch = () => {
    setIsSearchModalOpen(false);
  };

  useEffect(() => {
    // the sidebar follows the layout: open in the desktop layout, closed in the narrow one, initially and on resize
    setIsSidebarStartOpen(isDesktop);
  }, [isDesktop]);

  useEffect(() => {
    setIsSidebarEndOpen((isDesktop && pathname?.includes('configurator')) ?? false);
  }, [pathname, isDesktop]);

  useEffect(() => {
    // Decided after mount, so the static HTML never shows the keys of the wrong platform.
    setSearchShortcut(
      /Mac|iPhone|iPad/.test(navigator.platform)
        ? { keys: '⌘ K', aria: 'Meta+K' }
        : { keys: 'Ctrl K', aria: 'Control+K' }
    );

    const onKeyDown = (event: KeyboardEvent) => {
      // Shift and Alt make other shortcuts, such as the web console in Firefox.
      if (event.defaultPrevented || event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setIsSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const onNavigationChange = () => {
    if (!isDesktop && isSidebarStartOpen) {
      setIsSidebarStartOpen(false);
    }
  };

  return (
    <PCanvas
      className="[--p-canvas-sidebar-start-width:315px] [--p-canvas-sidebar-end-width:315px]"
      sidebarStartOpen={isSidebarStartOpen}
      sidebarEndOpen={isSidebarEndOpen}
      onSidebarStartUpdate={onSidebarStartUpdate}
      onSidebarEndDismiss={onSidebarEndDismiss}
    >
      <PLinkPure slot="header-start" icon="arrow-down" className="sr-only focus-within:not-sr-only">
        {/* A plain anchor, as `next/link` scrolls to the content but leaves the focus on the link. */}
        <a href="#main-content">Skip to content</a>
      </PLinkPure>
      <DocsLink slot="title" href="/">
        Porsche Design System
      </DocsLink>

      <PBanner open={isOutdatedVersionBannerOpen} onDismiss={() => setIsIsOutdatedVersionBannerOpen(false)}>
        <div className="flex flex-col gap-fluid-xs">
          You are currently viewing an earlier release of the Porsche Design System.
          {/* A plain anchor, not `next/link`: the latest release is another deployment, and `next/link` would prefix the
              basePath of this one. A root-absolute href is resolved against the current origin, so the deployment is not
              bound to one domain and nothing depends on `window`. */}
          <PLinkPure className="self-start">
            <a href="/">Switch to the latest Porsche Design System documentation.</a>
          </PLinkPure>
        </div>
      </PBanner>

      {/* Built by hand, as no PDS component is a button that looks like a field: the colors, border and hover of
          p-input-search, fully rounded. In a header narrower than `@xl` only an icon shows, as with the other header
          buttons. The header of p-canvas is the container, as open sidebars narrow it in a wide window. */}
      <button
        slot="header-end"
        type="button"
        onClick={onOpenSearch}
        aria-haspopup="dialog"
        aria-label="Search"
        aria-keyshortcuts={searchShortcut?.aria}
        className="flex items-center justify-center gap-3 size-9 @xl:w-auto @xl:ps-3 @xl:pe-1.5 rounded-full border border-contrast-lower bg-frosted text-xs text-contrast-medium cursor-pointer transition-colors hover:border-primary focus-visible:outline outline-focus outline-offset-2"
      >
        <PIcon className="@xl:hidden" name="search" size="xs" color="contrast-medium" aria-hidden="true" />
        <span className="hidden @xl:inline">Search</span>
        {/* Trimmed to the cap height, so ⌘ and K sit in the middle. */}
        {searchShortcut && (
          <kbd className="hidden @xl:inline-grid place-items-center h-5 px-1.5 rounded-full border border-contrast-lower font-sans text-2xs leading-none [text-box:trim-both_cap_alphabetic] text-contrast-medium">
            {searchShortcut.keys}
          </kbd>
        )}
      </button>
      <PLink
        slot="header-end"
        iconSource={withBasePath('/assets/github.svg')}
        variant="secondary"
        compact={true}
        hideLabel={true}
        href="https://github.com/porsche-design-system/porsche-design-system"
        target="_blank"
        aria={{ 'aria-description': 'External link, opens in new tab' }}
      >
        GitHub repository of Porsche Design System
      </PLink>
      <PButton
        slot="header-end"
        icon="configurate"
        variant="secondary"
        type="button"
        compact={true}
        hideLabel={true}
        onClick={onSidebarEndToggle}
        aria={{ 'aria-expanded': isSidebarEndOpen }}
      >
        {isSidebarEndOpen ? 'Close' : 'Open'} settings sidebar
      </PButton>

      <div className="z-0 relative @container grid grid-cols-(--porsche-canvas-grid) gap-x-fluid-md">
        <Search isSearchOpen={isSearchModalOpen} onDismissSearch={onDismissSearch} />
        {children}
      </div>

      <div slot="sidebar-start">
        <Navigation pdsVersion={pdsVersion} onNavigate={onNavigationChange} />
      </div>
      <div slot="sidebar-end" className="flex flex-col gap-fluid-sm">
        <div className="flex flex-col gap-fluid-sm mb-fluid-lg">
          <PHeading size="sm" tag="h2" weight="semibold">
            Global settings
          </PHeading>
          <ThemeSelect
            value={storefrontColorScheme}
            onThemeChange={(e): void => setStorefrontColorScheme(e.detail.value as ColorScheme)}
            compact={true}
          />
          <DirectionSelect
            value={storefrontDirection}
            onDirectionChange={(e): void => setStorefrontDirection(e.detail.value as StorefrontDirection)}
          />
          <TextZoomSelect
            value={storefrontTextZoom}
            onTextZoomChange={(e): void => setStorefrontTextZoom(e.detail.value as StorefrontTextZoom)}
          />
        </div>
      </div>
    </PCanvas>
  );
};
