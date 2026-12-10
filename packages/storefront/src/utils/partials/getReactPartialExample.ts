import type { PartialLocation, PartialParam, Partials } from '@/models/partials';
import { formatPartialCall } from '@/utils/partials/formatPartialParams';

const partialImportPath = '@porsche-design-system/components-react/partials';

/** The line of `index.html` that calls the partial, the one line of the usage that changes with its options. */
export const getReactPartialLine = (name: Partials, params: PartialParam[]) =>
  `<%= require('${partialImportPath}').${formatPartialCall(name, params)} %>`;

export const getReactPartialExample = (name: Partials, location: PartialLocation, params: PartialParam[]) =>
  `<${location}>
  ${getReactPartialLine(name, params)}
</${location}>`;
