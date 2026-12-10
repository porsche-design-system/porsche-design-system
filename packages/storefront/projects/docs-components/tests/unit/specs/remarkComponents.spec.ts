import { compile } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import { describe, expect, it } from 'vitest';
import remarkComponents from '../../../src/remark-components.mjs';

const compileMdx = (value: string) =>
  compile({ value, path: 'page.mdx' }, { remarkPlugins: [remarkGfm, remarkComponents] });

describe('remarkComponents', () => {
  it('allows components of the package, composed MDX and HTML', async () => {
    await expect(
      compileMdx(
        [
          "import { Notification } from '@porsche-design-system/docs-components/content/Notification';",
          "import License from './license.mdx';",
          "import { buttonMeta } from './button.meta';",
          '',
          '<Notification heading="Note">Text</Notification>',
          '',
          '<License />',
          '',
          '<buttonMeta.introduction />',
          '',
          'Line<br />break',
        ].join('\n')
      )
    ).resolves.toBeDefined();
  });

  it('fails for a component imported from elsewhere, with its position', async () => {
    await expect(
      compileMdx("import { PTag } from '@porsche-design-system/components-react/ssr';\n\n<PTag>react@19</PTag>")
    ).rejects.toMatchObject({
      reason:
        '<PTag> must be imported from @porsche-design-system/docs-components/<topic>/<Name>, not from @porsche-design-system/components-react/ssr, so it renders to Markdown too.',
      line: 3,
      column: 1,
    });
  });

  it('fails for a component that is not imported, e.g. one provided by mdx-components', async () => {
    await expect(compileMdx('<Notification>Text</Notification>')).rejects.toMatchObject({
      reason:
        '<Notification> must be imported from @porsche-design-system/docs-components/<topic>/<Name>, so it renders to Markdown too.',
      line: 1,
      column: 1,
    });
  });
});
