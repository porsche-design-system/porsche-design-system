import { constantCase } from 'change-case';
import type { PartialLocation, PartialParam, Partials } from '@/models/partials';
import { formatPartialCall } from '@/utils/partials/formatPartialParams';

const partialImportPath = '@porsche-design-system/components-js/partials';

const getPlaceholder = (name: Partials) => `PLACEHOLDER_${constantCase(name.replace('get', ''))}`;

/**
 * The call of the partial as the script of `package.json` holds it: within a JSON string and a single-quoted shell
 * string, so with escaped double quotes: `getFontLinks({ cdn: \"cn\" })`.
 */
export const getVanillaJsPartialCall = (name: Partials, params: PartialParam[]) =>
  formatPartialCall(name, params).replace(/'/g, '\\"');

/** The script of `package.json` that calls the partial, the one line of the usage that changes with its options. */
export const getVanillaJsPartialLine = (name: Partials, params: PartialParam[]) => {
  const placeholder = getPlaceholder(name);
  const partialCall = `require(\\"${partialImportPath}\\").${getVanillaJsPartialCall(name, params)}`;

  return `"replace": "placeholder='<!--${placeholder}-->' && partial=$placeholder$(node -e 'console.log(${partialCall})') && regex=$placeholder'.*' && sed -i '' -E -e \\"s^$regex^$partial^\\" index.html"`;
};

export const getVanillaJsPartialExample = (name: Partials, location: PartialLocation, params: PartialParam[]) =>
  `<!-- index.html -->
<${location}>
  <!--${getPlaceholder(name)}-->
</${location}>

<!-- package.json (tested on macOS, the script may need to be adjusted depending on the operating system used) -->
<!-- make sure to adjust the path to the index.html file -->
"scripts": {
  "prestart": "npm run replace",
  ${getVanillaJsPartialLine(name, params)}
}`;
