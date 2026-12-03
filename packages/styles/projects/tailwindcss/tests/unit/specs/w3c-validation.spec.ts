import fs from 'node:fs';
import path from 'node:path';
import {
  formatW3CMessages,
  validateCssWithW3C,
  W3CRateLimitError,
  type W3CValidationMessage,
} from '@porsche-design-system/testing';
import { describe, expect, it } from 'vitest';

const distDir = path.resolve(__dirname, '../../../dist');

const cssFiles = ['index.css'];

const readCss = (file: string) => fs.readFileSync(path.join(distDir, file), 'utf-8');

// Known false positives — Tailwind v4 at-rules not recognized by the W3C validator.
const KNOWN_FALSE_POSITIVES: Array<(e: W3CValidationMessage) => boolean> = [
  (e) => e.message.includes('Unrecognized at-rule') && e.message.includes('@utility'),
  (e) => e.message.includes('Unrecognized at-rule') && e.message.includes('@theme'),
];

const filterFalsePositives = (errors: W3CValidationMessage[]): W3CValidationMessage[] =>
  errors.filter((e) => !KNOWN_FALSE_POSITIVES.some((fn) => fn(e)));

describe('W3C CSS validation (tailwindcss)', () => {
  it.for(cssFiles)('%s should be valid CSS per W3C CSS validator', { timeout: 60_000 }, async (file, { skip }) => {
    const result = await validateCssWithW3C(readCss(file)).catch((error: unknown) => {
      // The validator limits the requests of an address CI shares with others, which says nothing about the CSS.
      if (error instanceof W3CRateLimitError) {
        skip(`${error.message}, so ${file} was not validated`);
      }
      throw error;
    });
    const realErrors = filterFalsePositives(result.errors);
    if (realErrors.length > 0) {
      console.error(`W3C validation errors in ${file}:\n${formatW3CMessages(realErrors)}`);
    }
    expect(realErrors, `W3C validator reported errors for ${file}`).toEqual([]);
  });
});
