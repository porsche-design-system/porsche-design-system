import {
  createPage,
  getPageExampleCodePath,
  type Page,
  pageExampleCode,
  pageTitle,
} from '@porsche-design-system/docs-components/markdown';
import type { PageExample } from '@porsche-design-system/examples';
import { pageExamples } from '@porsche-design-system/examples-pages';
import { withMediaOrigin } from './exampleMediaOrigin';
import { getExampleMediaPath, toDeployedExample } from './examples';
import { getBasePath } from './getBasePath';
import { STOREFRONT_ORIGIN } from './storefrontUrl';

/**
 * The code of the patterns and templates gets Markdown files of its own, next to their built pages
 * (`examples/patterns/header/overlay.md`), which the page that shows an example links instead of holding its code:
 * inline, Forms and Personalized Mailing exceed what fetch tools pass on unabridged (`docs/docs-components-design.md`,
 * Output).
 */

/** The code of an example as a page of the Markdown output, with the example it is written from. */
export type ExampleCodeFile = { page: Page; example: PageExample };

type Node = { type: string; url?: string; children?: Node[] };

const hasLink = (node: Node, url: string): boolean =>
  (node.type === 'link' && node.url === url) || (node.children ?? []).some((child) => hasLink(child, url));

/**
 * The code of every pattern and template a page with Markdown links, which `Example` does for each one it renders. Its
 * media are absolute URLs of this deployment, as in StackBlitz, so the code works where it is copied to.
 *
 * @param pages the pages with Markdown; an example none of them shows gets no file.
 */
export const getExampleCodeFiles = (pages: readonly Page[], basePath = getBasePath()): ExampleCodeFile[] =>
  Object.values(pageExamples).flatMap((example: PageExample) => {
    const codePath = getPageExampleCodePath(example);
    const shownOn = pages.find((page) => Object.values(page.trees).some((tree) => tree && hasLink(tree, codePath)));
    if (!shownOn) {
      return [];
    }
    const deployed = withMediaOrigin(
      toDeployedExample(example, basePath),
      STOREFRONT_ORIGIN,
      getExampleMediaPath(basePath)
    );
    const page = createPage(
      {
        route: codePath.slice(1).replace(/\.md$/, ''),
        file: `@porsche-design-system/examples/${example.id}`,
        place: shownOn.place,
      },
      { title: example.title, description: example.description },
      pageExampleCode(deployed, { title: pageTitle(shownOn), route: `/${shownOn.route}` })
    );
    return [{ page, example }];
  });
