import type { Locator } from '@playwright/test';

export const waitForAnimationsFinished = (locator: Locator): Promise<void> =>
  locator.evaluate(async (el) => {
    // A host does not report the animations inside its shadow root.
    const fromShadowRoots = (elements: Element[]): Animation[] =>
      elements.flatMap(({ shadowRoot }) =>
        shadowRoot ? [...shadowRoot.getAnimations(), ...fromShadowRoots([...shadowRoot.querySelectorAll('*')])] : []
      );

    while (true) {
      // One frame lets an animation that starts when another ends show up in the next check.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const animations = [
        ...el.getAnimations({ subtree: true }),
        ...fromShadowRoots([el, ...el.querySelectorAll('*')]),
      ].filter((a) => a.effect?.getComputedTiming().endTime !== Infinity && (a.playState === 'running' || a.pending));
      if (!animations.length) {
        return;
      }
      await Promise.allSettled(animations.map((a) => a.finished));
    }
  });

export const waitForScrollEnd = async (
  scrollArea: Locator,
  action: () => Promise<unknown>,
  timeout = 3000
): Promise<void> => {
  // Smooth scrolling is not an animation, so the browser reports its end only through scrollend.
  // The listener comes first, because a scroll can start and end inside the action.
  const listener = await scrollArea.evaluateHandle((el) => {
    const controller = new AbortController();
    const ended = new Promise<void>((resolve) =>
      el.addEventListener('scrollend', () => resolve(), { once: true, signal: controller.signal })
    );
    return { ended, stop: () => controller.abort() };
  });
  try {
    await action();
    const hasScrolled = await listener.evaluate(({ ended }, timeout) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      return Promise.race([
        ended.then(() => true),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), timeout);
        }),
      ]).finally(() => clearTimeout(timer));
    }, timeout);
    if (!hasScrolled) {
      throw new Error(`waitForScrollEnd: the action did not end a scroll within ${timeout} ms`);
    }
  } finally {
    await listener.evaluate(({ stop }) => stop());
    await listener.dispose();
  }
};
