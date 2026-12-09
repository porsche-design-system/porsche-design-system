import type { PartialParam, Partials } from '@/models/partials';
import { formatPartialCall } from '@/utils/partials/formatPartialParams';

const partialImportPath = '@porsche-design-system/components-react/partials';

/** What a root layout needs of each partial: the loader script as an element, everything else as data. */
const FORMATS: Record<Partials, 'js' | 'jsx'> = {
  getComponentChunkLinks: 'js',
  getFontLinks: 'js',
  getIconLinks: 'js',
  getLoaderScript: 'jsx',
  getMetaTagsAndIconLinks: 'js',
};

/** The call of the partial in a root layout, with the format it needs there in front of its options. */
export const getNextPartialCall = (name: Partials, params: PartialParam[]) =>
  formatPartialCall(name, [{ key: 'format', value: FORMATS[name] }, ...params]);

const lines: Record<Partials, (call: string) => string> = {
  getMetaTagsAndIconLinks: (call) => `const { themeColor, appleWebApp, icons, manifest } = ${call};`,
  getComponentChunkLinks: (call) => `${call}.forEach(({ href, options }) => preload(href, options));`,
  getFontLinks: (call) => `${call}.forEach(({ href, options }) => preload(href, options));`,
  getIconLinks: (call) => `${call}.forEach(({ href }) => prefetchDNS(href));`,
  getLoaderScript: (call) => `{${call}}`,
};

/** The line of the root layout that calls the partial, the one line of the usage that changes with its options. */
export const getNextPartialLine = (name: Partials, params: PartialParam[]) =>
  lines[name](getNextPartialCall(name, params));

const layout = `export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {`;

const usages: Record<Partials, (line: string) => string> = {
  getMetaTagsAndIconLinks: (line) => `/* ./app/layout.tsx */
import type { Metadata, Viewport } from "next";
import { getMetaTagsAndIconLinks } from '${partialImportPath}';

${line}

export const viewport: Viewport = {
  themeColor,
};

export const metadata: Metadata = {
  appleWebApp,
  icons,
  /* Next.js currently automatically sets crossorigin="use-credentials" on the manifest link which causes cors problems */
  /* manifest */
};`,
  getComponentChunkLinks: (line) => `/* ./app/layout.tsx */
import React from 'react';
import { preload } from 'react-dom';
import { getComponentChunkLinks } from '${partialImportPath}';

${layout}
  ${line}

  /* root layout... */
}`,
  getFontLinks: (line) => `/* ./app/layout.tsx */
import React from 'react';
import { preload } from 'react-dom';
import { getFontLinks } from '${partialImportPath}';

${layout}
  ${line}

  /* root layout... */
}`,
  getIconLinks: (line) => `/* ./app/layout.tsx */
import React from 'react';
import { prefetchDNS } from 'react-dom';
import { getIconLinks } from '${partialImportPath}';

${layout}
  ${line}

  /* root layout... */
}`,
  getLoaderScript: (line) => `/* ./app/layout.tsx */
import React from 'react';
import { getLoaderScript } from '${partialImportPath}';

${layout}
  return (
    <>
      {children}
      ${line}
    </>
  );
}`,
};

/** The usage of a partial in the root layout of a Next.js app, a module that parses as TSX. */
export const getNextPartialExample = (name: Partials, params: PartialParam[]) =>
  usages[name](getNextPartialLine(name, params));
