import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import type { Partials } from '@/models/partials';
import { getNextPartialCall, getNextPartialExample, getNextPartialLine } from '@/utils/partials/getNextPartialExample';

const CDN = [{ key: 'cdn', value: 'cn' }];

const PARTIALS: Partials[] = [
  'getComponentChunkLinks',
  'getFontLinks',
  'getIconLinks',
  'getLoaderScript',
  'getMetaTagsAndIconLinks',
];

/** The syntax errors of a module, as the compiler reports them without resolving its imports. */
const syntaxErrors = (code: string): string[] =>
  (
    ts.transpileModule(code, {
      fileName: 'layout.tsx',
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.Preserve },
    }).diagnostics ?? []
  ).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n'));

describe('getNextPartialExample', () => {
  it.each(PARTIALS)('returns the usage of %s as a module that parses as TSX', (name) => {
    expect(syntaxErrors(getNextPartialExample(name, []))).toEqual([]);
    expect(syntaxErrors(getNextPartialExample(name, CDN))).toEqual([]);
  });

  it.each(PARTIALS)(
    'writes the comments of %s as TSX does, and calls the partial once, as returned on its own',
    (name) => {
      const usage = getNextPartialExample(name, CDN);

      expect(usage).not.toContain('<!--');
      expect(usage.split(`${name}(`)).toHaveLength(2);
      expect(usage).toContain(`${getNextPartialLine(name, CDN)}\n`);
      expect(getNextPartialLine(name, CDN)).toContain(getNextPartialCall(name, CDN));
      expect(usage).toBe(usage.trim());
    }
  );
});

describe('getNextPartialCall', () => {
  it('passes the format a root layout needs in front of the options', () => {
    expect(getNextPartialCall('getFontLinks', CDN)).toBe("getFontLinks({ format: 'js', cdn: 'cn' })");
    expect(getNextPartialCall('getLoaderScript', [])).toBe("getLoaderScript({ format: 'jsx' })");
  });
});

describe('getNextPartialLine', () => {
  it('returns the line of the root layout that holds the call', () => {
    expect(getNextPartialLine('getFontLinks', CDN)).toBe(
      "getFontLinks({ format: 'js', cdn: 'cn' }).forEach(({ href, options }) => preload(href, options));"
    );
    expect(getNextPartialLine('getLoaderScript', [])).toBe("{getLoaderScript({ format: 'jsx' })}");
  });
});
