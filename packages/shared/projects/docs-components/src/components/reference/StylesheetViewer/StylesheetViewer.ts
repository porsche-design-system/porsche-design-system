import { defineMarkdownComponent } from '../../../renderer/define';

export type StylesheetViewerProps = {
  file: 'color-scheme.css' | 'font-face.css' | 'normalize.css' | 'variables.css';
};
/**
 * The formatted source of a published stylesheet, for reference only, under a sentence that says so.
 *
 * In Markdown, nothing: the page names the import of the file, which is where the installed package has it, in the
 * installed version. Its content repeats what the page documents, and `font-face.css` holds hashed file names.
 */
export const StylesheetViewer = defineMarkdownComponent<StylesheetViewerProps>('StylesheetViewer', () => []);
