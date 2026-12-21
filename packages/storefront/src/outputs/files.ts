import {
  frontmatter,
  type Output,
  type OutputFile,
  type Page,
  pageTitle,
} from '@porsche-design-system/docs-components/markdown';
import { type Framework, frameworkNameMap } from '@porsche-design-system/shared/models';
import { withMediaUrls } from '../utils/examples';
import { htmlLink } from './markdown';

/**
 * What a file of an output holds, the same in every output: YAML frontmatter, then its Markdown with the links of the
 * output. So a page reads the same next to the HTML of the Storefront and in a skill, but for where its links lead.
 */

export type OutputFileOptions = {
  /** The Storefront the files mirror, with its base path: `https://designsystem.porsche.com/pr-4777`. */
  storefrontUrl: string;
  /** The version of the Porsche Design System the files describe, e.g. `4.12.0`. */
  version: string;
};

/** The files of a page whose renderings differ, one per framework, for the file at its path that lists them. */
export const variantsOf = ({ files }: Pick<Output, 'files'>, page: Page): { path: string; framework: Framework }[] =>
  files.flatMap((file) =>
    file.type === 'page' && file.page === page && file.framework ? [{ path: file.path, framework: file.framework }] : []
  );

/**
 * A file of an output as it is written.
 * - A page: its frontmatter names the HTML page it mirrors. Its title is the one of the HTML page, which names the
 *   category, so the files of an agent are told apart: `Introduction - SCSS`, `Border: Usage - Emotion`.
 * - An example: its frontmatter names the built page it is the code of, and its code names its media by their URLs on
 *   the Storefront, so it works where it is copied to.
 * - The file at the path of a page that differs per framework lists its variants, so a guessed URL never returns code
 *   for the wrong framework.
 */
export const outputFile = (output: Output, file: OutputFile, { storefrontUrl, version }: OutputFileOptions): string => {
  if (file.type === 'example') {
    const { title, description, url } = file.document;
    return (
      frontmatter({ title, description, url: `${storefrontUrl}${url}`, version }) +
      withMediaUrls(output.toMarkdown(file), storefrontUrl)
    );
  }

  const { page } = file;
  const pageFrontmatter = (framework?: Framework): string =>
    frontmatter({
      title: page.metadata.title ?? pageTitle(page),
      description: page.metadata.description,
      url: htmlLink(storefrontUrl, page.route),
      version,
      framework,
    });

  if (file.type === 'variants') {
    return (
      pageFrontmatter() +
      [
        `# ${pageTitle(page)}`,
        '',
        "This page differs per framework. Read the variant for your project's framework:",
        '',
        ...variantsOf(output, page).map(
          ({ path, framework }) =>
            `- [${frameworkNameMap[framework]}](${output.definition.links.file(path, file.path)})`
        ),
        '',
      ].join('\n')
    );
  }

  return pageFrontmatter(file.framework) + output.toMarkdown(file);
};
