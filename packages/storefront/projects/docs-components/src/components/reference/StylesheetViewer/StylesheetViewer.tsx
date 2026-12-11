import fs from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import type { ReactProps } from '../../../react';
import { CodeBlock } from '../../elements/CodeBlock';
import { P } from '../../elements/Typography';
import type { StylesheetViewerProps } from './StylesheetViewer.contract';

// TODO: it would be better to resolve the path from npm package entrypoint
const filePath = path.resolve(process.cwd(), '../components-react/dist/react-wrapper/stylesheets');

export const StylesheetViewer = async ({ file }: ReactProps<StylesheetViewerProps>) => {
  const rawCss = fs.readFileSync(path.resolve(`${filePath}/${file}`), 'utf8');
  const formattedCss = await prettier.format(rawCss, { parser: 'css' });
  const content = `/* @porsche-design-system/components-{js|angular|react|vue}/${file} */\n\n${formattedCss}`;

  return (
    <>
      <P>
        Below is the content of the stylesheet file for reference only.{' '}
        <strong>Don't copy this into your project</strong> — use the import statement above instead:
      </P>
      <CodeBlock className="markup select-none my-fluid-md" language="css" label={file}>
        {content}
      </CodeBlock>
    </>
  );
};
