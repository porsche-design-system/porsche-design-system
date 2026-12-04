import { declareMarkdownComponent } from '../../../renderer/define';

export type StylesheetViewerProps = {
  file: 'color-scheme.css' | 'font-face.css' | 'normalize.css' | 'variables.css';
};
/** The formatted source of a published stylesheet. */
export const StylesheetViewer = declareMarkdownComponent<StylesheetViewerProps>('StylesheetViewer');
