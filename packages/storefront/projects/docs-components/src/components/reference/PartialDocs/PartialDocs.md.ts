import type { Code, Paragraph, RootContent } from 'mdast';
import { defineMarkdownComponent, subheading } from '../../../renderer/define';
import { PARTIAL_LINE_LANGUAGES, type PartialDocsProps, type PartialUsageFramework } from './PartialDocs.contract';

/** The info string of the fence of a usage: what most of it is written in, as it spans several files. */
const USAGE_LANGUAGES = {
  'vanilla-js': 'html',
  angular: 'ts',
  react: 'html',
  vue: 'ts',
  next: 'tsx',
} as const satisfies Record<PartialUsageFramework, string>;

const paragraph = (...children: Paragraph['children']): Paragraph => ({ type: 'paragraph', children });

const text = (value: string): Paragraph => paragraph({ type: 'text', value });

/**
 * The usage of a partial per framework, the alternatives to it and the output of each. The page passes the usage and
 * the alternatives, as the Storefront writes them (`getPartialDocs`).
 *
 * In Markdown, the usage for the framework being written, for React followed by the one for Next.js, then each
 * alternative under a heading: its name with the call that changes, and the line of the usage that holds it. The output
 * is left out: it holds hashed file names, which a project generates at build time and an agent must not copy.
 *
 * @example
 * ```html
 * <head>
 *   <%= require('@porsche-design-system/components-react/partials').getFontLinks() %>
 * </head>
 * ```
 *
 * The output of `getFontLinks()` contains hashed file names, which change with every release: generate it at build
 * time, as shown, and never copy it into your code.
 *
 * ### Alternatives
 *
 * The same usage with other options: the call that changes, and the line of the usage that holds it.
 *
 * Force using China CDN: `getFontLinks({ cdn: 'cn' })`
 *
 * ```html
 * <%= require('@porsche-design-system/components-react/partials').getFontLinks({ cdn: 'cn' }) %>
 * ```
 */
export const PartialDocs = defineMarkdownComponent<PartialDocsProps>(
  'PartialDocs',
  ({ partial: { name, usage, alternatives } }, { framework }) => {
    const keys: PartialUsageFramework[] = framework === 'react' ? ['react', 'next'] : [framework];
    const usageCode = (key: PartialUsageFramework): Code => ({
      type: 'code',
      lang: USAGE_LANGUAGES[key],
      value: usage[key],
    });

    return [
      ...keys.flatMap((key) => (key === 'next' ? [text('With Next.js:'), usageCode(key)] : [usageCode(key)])),
      paragraph(
        { type: 'text', value: 'The output of ' },
        { type: 'inlineCode', value: `${name}()` },
        {
          type: 'text',
          value:
            ' contains hashed file names, which change with every release: generate it at build time, as shown, and ' +
            'never copy it into your code.',
        }
      ),
      ...(alternatives.length === 0
        ? []
        : [
            subheading([{ type: 'text', value: 'Alternatives' }]),
            text('The same usage with other options: the call that changes, and the line of the usage that holds it.'),
            ...alternatives.flatMap((alternative) =>
              keys.flatMap((key): RootContent[] => [
                paragraph(
                  { type: 'text', value: `${key === 'next' ? 'With Next.js' : alternative.name}: ` },
                  { type: 'inlineCode', value: alternative.call[key] }
                ),
                { type: 'code', lang: PARTIAL_LINE_LANGUAGES[key], value: alternative.line[key] },
              ])
            ),
          ]),
    ];
  }
);
