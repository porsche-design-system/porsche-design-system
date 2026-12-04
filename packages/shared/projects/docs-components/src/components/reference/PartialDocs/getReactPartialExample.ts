import type { PartialName } from '@porsche-design-system/shared';
import { formatPartialParams } from './formatPartialParams';
import type { PartialCall, PartialLocation } from './PartialDocs';

export const getReactPartialExample = (name: PartialName, location: PartialLocation, partialCall: PartialCall[]) => {
  const partialImportPath = '@porsche-design-system/components-react/partials';
  const partialRequirePath = `require('${partialImportPath}').${name}`;
  const glue = '\n  ';
  return `<${location}>\n  ${partialCall
    .map(({ params, comment }) => {
      return [comment && `<!-- ${comment} -->`, `<%= ${partialRequirePath}(${formatPartialParams(params)}) %>`]
        .filter(Boolean)
        .join(glue);
    })
    .join('\n\n  ')}\n</${location}>`;
};
