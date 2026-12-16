import { act, render, renderHook, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const query = '(min-width: 1000px)';

const mockMatchMedia = (initialMatches: boolean) => {
  const listeners = new Set<() => void>();
  const mediaQueryList = {
    matches: initialMatches,
    addEventListener: vi.fn((_: string, listener: () => void) => listeners.add(listener)),
    removeEventListener: vi.fn((_: string, listener: () => void) => listeners.delete(listener)),
  };
  const matchMedia = vi.fn(() => mediaQueryList);
  vi.stubGlobal('matchMedia', matchMedia);

  return {
    matchMedia,
    listeners,
    change: (matches: boolean) => {
      mediaQueryList.matches = matches;
      for (const listener of listeners) {
        listener();
      }
    },
  };
};

const TestComponent = () => <div data-testid="matches">{String(useMediaQuery(query))}</div>;

describe('useMediaQuery()', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([true, false])('should return %s when the media query initially matches=%s', (matches) => {
    const { matchMedia } = mockMatchMedia(matches);

    const { result } = renderHook(() => useMediaQuery(query));

    expect(matchMedia).toHaveBeenCalledWith(query);
    expect(result.current).toBe(matches);
  });

  it('should update when the media query changes', () => {
    const { change } = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery(query));

    act(() => change(true));
    expect(result.current).toBe(true);

    act(() => change(false));
    expect(result.current).toBe(false);
  });

  it('should stop listening on unmount', () => {
    const { listeners } = mockMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery(query));
    expect(listeners.size).toBe(1);

    unmount();

    expect(listeners.size).toBe(0);
  });

  it('should render false on the server and the current value after hydration', () => {
    const { matchMedia } = mockMatchMedia(true);

    const container = document.createElement('div');
    container.innerHTML = renderToString(<TestComponent />);
    expect(container.textContent).toBe('false');
    expect(matchMedia).not.toHaveBeenCalled();

    document.body.append(container);
    render(<TestComponent />, { container, hydrate: true });

    expect(screen.getByTestId('matches')).toHaveTextContent('true');
  });
});
