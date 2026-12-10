import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * TSX has no link test as MDX has (`links.spec.ts`), and the check of the exported HTML (`scripts/htmlReferences.ts`)
 * only sees what is rendered on the server, in a build with a base path. So the sources are checked here: every file of
 * `public/assets` they name exists, is written from the root and reaches an element with the base path.
 */

const storefrontDir = path.resolve(import.meta.dirname, '../../..');
const srcDir = path.join(storefrontDir, 'src');

/** A file of `public/assets`, from the root or relative: `/assets/github.svg`, `assets/github.svg`. */
const PUBLIC_FILE = /^\/?assets\/[^\s?#]+\.[a-z\d]+$/i;

/** What adds the base path, or the origin and the base path, to its argument. */
const ADDS_BASE_PATH = new Set(['withBasePath', 'getStorefrontUrl']);

type PublicFile = { file: string; line: number; path: string; node: ts.Node };

/** The React implementations of the components MDX uses; their Markdown side writes routes, which each output resolves. */
const docsComponentsDir = path.join(storefrontDir, 'projects', 'docs-components', 'src');

/**
 * The sources of the Storefront, without their tests and without its stories: those write their media as an app does,
 * `assets/lights.jpg`, which `StoryPreview` resolves against its `baseUrl`.
 */
const sourceFiles = [srcDir, docsComponentsDir].flatMap((dir) =>
  fs
    .readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !/\.(spec|stories|md|contract)\.tsx?$/.test(file))
    .map((file) => path.join(dir, file))
);

const publicFiles: PublicFile[] = sourceFiles.flatMap((file) => {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const found: PublicFile[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) && PUBLIC_FILE.test(node.text)) {
      found.push({
        file: path.relative(storefrontDir, file),
        line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
        path: node.text,
        node,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
});

const describeFile = ({ file, line, path: publicPath }: PublicFile): string => `${file}:${line} ${publicPath}`;

/** The JSX attribute a file is the value of, also through a condition, unless a call adds the base path before. */
const getUnprefixedAttribute = ({ node }: PublicFile): ts.JsxAttribute | undefined => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (ts.isCallExpression(parent) && ADDS_BASE_PATH.has(parent.expression.getText())) {
      return undefined;
    }
    if (ts.isJsxAttribute(parent)) {
      return parent;
    }
  }
  return undefined;
};

const isSrcOfDocsImage = (attribute: ts.JsxAttribute): boolean =>
  attribute.name.getText() === 'src' && attribute.parent.parent.tagName.getText() === 'DocsImage';

describe('files of public/ in the sources', () => {
  it('are found by this test', () => {
    expect(publicFiles.length).toBeGreaterThan(20);
  });

  it('exist', () => {
    const missing = publicFiles
      .filter(({ path: publicPath }) => !fs.existsSync(path.join(storefrontDir, 'public', publicPath)))
      .map(describeFile);

    expect(missing).toEqual([]);
  });

  it('are written from the root: /assets/…', () => {
    expect(publicFiles.filter(({ path: publicPath }) => !publicPath.startsWith('/')).map(describeFile)).toEqual([]);
  });

  it('reach an element with the base path: through DocsImage, withBasePath or getStorefrontUrl', () => {
    const withoutBasePath = publicFiles
      .filter((publicFile) => {
        const attribute = getUnprefixedAttribute(publicFile);
        return attribute !== undefined && !isSrcOfDocsImage(attribute);
      })
      .map(describeFile);

    expect(withoutBasePath).toEqual([]);
  });
});
