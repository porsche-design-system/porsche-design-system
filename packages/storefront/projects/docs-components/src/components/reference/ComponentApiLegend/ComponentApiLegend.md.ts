import { defineMarkdownComponent } from '../../../renderer/define';
import type { ComponentApiLegendProps } from './ComponentApiLegend.contract';

/**
 * What the icons next to the names of several APIs stand for, once at the end of a page that renders more than one
 * `ComponentApi`, each with `showLegend={false}`. A page with one API needs none: `ComponentApi` ends with its own.
 *
 * In Markdown, nothing: `ComponentApi` writes the flags in words.
 */
export const ComponentApiLegend = defineMarkdownComponent<ComponentApiLegendProps>('ComponentApiLegend', () => []);
