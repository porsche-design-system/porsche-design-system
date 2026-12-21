import type { Output } from '@porsche-design-system/docs-components/markdown';
import type { DeprecationSource } from './types';

/**
 * The index of deprecated APIs is derived from the meta packages, not from a page, so nothing renders its references:
 * each names the page that documents a replacement by the file the skill has for it (`skillReference`). Fails for a
 * reference the output has no file for, so the index can't name a page that was renamed or left out.
 */
export const assertOutputReferences = (
  sources: readonly DeprecationSource[],
  { files, definition }: Pick<Output, 'files' | 'definition'>
): void => {
  const paths = new Set(files.map((file) => file.path));
  const missing = sources
    .flatMap((source) => source.entries)
    .filter((entry) => entry.reference && !paths.has(entry.reference));
  if (missing.length > 0) {
    throw new Error(
      `Output "${definition.name}": the index of deprecated APIs names files it does not have:\n` +
        missing.map((entry) => `- ${entry.reference} for ${entry.id}`).join('\n')
    );
  }
};
