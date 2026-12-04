import fs from 'node:fs';
import path from 'node:path';
import type { StylesheetViewer as StylesheetViewerContract } from '@porsche-design-system/docs-components/reference/StylesheetViewer';
import * as prettier from 'prettier';
import type { AsyncReactComponentOf } from '@/models/docsComponents';
import { CodeBlock } from '../../elements/CodeBlock';

// TODO: it would be better to resolve the path from npm package entrypoint
const filePath = path.resolve(process.cwd(), '../components-react/dist/react-wrapper/stylesheets');

export const StylesheetViewer: AsyncReactComponentOf<typeof StylesheetViewerContract> = async ({ file }) => {
  const rawCss = fs.readFileSync(path.resolve(`${filePath}/${file}`), 'utf8');
  const formattedCss = await prettier.format(rawCss, { parser: 'css' });
  const content = `/* @porsche-design-system/components-{js|angular|react|vue}/${file} */\n\n${formattedCss}`;

  return (
    <CodeBlock className="markup select-none my-fluid-md" language="css" label={file}>
      {content}
    </CodeBlock>
  );
};
