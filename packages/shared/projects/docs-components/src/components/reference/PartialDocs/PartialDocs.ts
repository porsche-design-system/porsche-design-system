import type { PartialName } from '@porsche-design-system/shared';
import type { Framework } from '@porsche-design-system/shared/models';
import type { Code, Paragraph, RootContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import { PARTIAL_LINE_LANGUAGES } from './data';

export type PartialParam = {
  key: string;
  value: string | string[];
};

export type PartialCall = {
  params: PartialParam[];
  /** Names an alternative, e.g. `Force using China CDN`. The first call, the usage, has none. */
  comment?: string;
};

/** What the usage of a partial is written for: every framework, and Next.js, whose usage differs from React's. */
export type PartialUsageFramework = Framework | 'next';

/**
 * Another way to call a partial: what it is for, the call as the usage of each framework holds it, and the line of that
 * usage it is in, complete, so it replaces that line as it is.
 */
export type PartialAlternative = {
  name: string;
  call: Record<PartialUsageFramework, string>;
  line: Record<PartialUsageFramework, string>;
};

/** A partial as `PartialDocs` reads it: what the Storefront writes about it (`getPartialDocs`). */
export type DocsPartial = {
  name: PartialName;
  /** How a project calls the partial and injects its output, per framework, with one call, to copy as it is. */
  usage: Record<PartialUsageFramework, string>;
  /** The alternatives to the call of the usage. */
  alternatives: PartialAlternative[];
  /** The calls whose output the Storefront shows: the one of the usage, then those of the alternatives. */
  partialCalls: PartialCall[];
};

export type PartialDocsProps = {
  /** The partial, as the page gets it: `partial={getPartialDocs('getFontLinks', 'head', [{ params: [] }])}`. */
  partial: DocsPartial;
};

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
            {
              type: 'heading' as const,
              depth: 3 as const,
              children: [{ type: 'text' as const, value: 'Alternatives' }],
            },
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
