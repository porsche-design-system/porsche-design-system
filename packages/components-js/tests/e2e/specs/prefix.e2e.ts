import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { setContentWithDesignSystem } from '../helpers';

type RenderedChild = { tagName: string; isDefined: boolean };

const prefixTagName = (prefix: string, tagName: string): string => (prefix ? `${prefix}-${tagName}` : tagName);

const getButton = (page: Page, prefix: string): Locator => page.locator(prefixTagName(prefix, 'p-button'));

const getRenderedChildren = (host: Locator): Promise<RenderedChild[]> =>
  host.evaluate((el) =>
    Array.from(el.shadowRoot?.querySelectorAll('*') ?? [])
      .filter((child) => /(^|-)p-[a-z-]+$/.test(child.localName))
      .map((child) => ({ tagName: child.localName, isDefined: child.matches(':defined') }))
  );

const getExpectedChildren = (prefix: string): RenderedChild[] => [
  { tagName: prefixTagName(prefix, 'p-spinner'), isDefined: true },
  { tagName: prefixTagName(prefix, 'p-icon'), isDefined: true },
];

const loadPrefix = (page: Page, prefix: string): Promise<void> =>
  page.evaluate((prefix) => (window as any).porscheDesignSystem.load({ prefix }), prefix);

const addButton = (page: Page, prefix: string): Promise<void> =>
  page.evaluate(
    (tagName) => {
      const el = document.createElement(tagName);
      el.setAttribute('loading', 'true');
      el.setAttribute('icon', 'arrow-right');
      el.textContent = 'Button';
      document.body.append(el);
    },
    prefixTagName(prefix, 'p-button')
  );

// Stencil 5 keeps one tag transformer for the whole runtime, which every prefix of a version shares. The loader sets it
// only while it registers the components of a prefix, so a component renders the children of its own prefix.
test.describe('with several prefixes of the same version', () => {
  test('should render the children of its own prefix in each component', async ({ page }) => {
    const prefixes = ['', 'my-prefix', 'other-prefix'];

    await setContentWithDesignSystem(
      page,
      `<script type="text/javascript">
        porscheDesignSystem.load({ prefix: 'my-prefix' });
        porscheDesignSystem.load({ prefix: 'other-prefix' });
      </script>
      ${prefixes
        .map((prefix) => prefixTagName(prefix, 'p-button'))
        .map((tagName) => `<${tagName} loading="true" icon="arrow-right">Button</${tagName}>`)
        .join('\n')}`
    );

    for (const prefix of prefixes) {
      await expect.poll(() => getRenderedChildren(getButton(page, prefix))).toEqual(getExpectedChildren(prefix));
    }
  });

  test('should render the children of its own prefix in each component after another prefix is registered', async ({
    page,
  }) => {
    await setContentWithDesignSystem(
      page,
      `<script type="text/javascript">porscheDesignSystem.load({ prefix: 'my-prefix' });</script>
      <my-prefix-p-button>Button</my-prefix-p-button>`
    );
    await expect.poll(() => getRenderedChildren(getButton(page, 'my-prefix'))).toEqual([]);

    await loadPrefix(page, 'late-prefix');
    await addButton(page, 'late-prefix');
    await getButton(page, 'my-prefix').evaluate((el) => {
      el.setAttribute('loading', 'true');
      el.setAttribute('icon', 'arrow-right');
    });

    for (const prefix of ['my-prefix', 'late-prefix']) {
      await expect.poll(() => getRenderedChildren(getButton(page, prefix))).toEqual(getExpectedChildren(prefix));
    }
  });
});
