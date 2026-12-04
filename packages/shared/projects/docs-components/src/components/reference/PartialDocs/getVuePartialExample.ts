import type { PartialName } from '@porsche-design-system/shared';
import { camelCase } from 'change-case';
import { formatPartialParams } from './formatPartialParams';
import type { PartialCall, PartialLocation } from './PartialDocs';

export const getVuePartialExample = (name: PartialName, location: PartialLocation, partialCalls: PartialCall[]) => {
  const partialImportPath = '@porsche-design-system/components-vue/partials';
  const partialRequirePath = `require('${partialImportPath}').${name}`;
  const glue = '\n  ';

  const vuePartials = partialCalls
    .map(({ params, comment }) => {
      return [
        comment && `        // ${comment}`,
        `        ${camelCase(name.replace('get', ''))}: ${partialRequirePath}(${formatPartialParams(params)}),`,
      ]
        .filter(Boolean)
        .join(glue);
    })
    .join('\n\n  ');

  return `<!-- prerequisite -->
<!-- docs: https://github.com/vbenjs/vite-plugin-html -->
npm install --save-dev vite-plugin-html

<!-- index.html -->
<${location}>
  <%- ${camelCase(name.replace('get', ''))} %>
</${location}>

<!-- vite.config.ts -->
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { createHtmlPlugin } from 'vite-plugin-html';

export default defineConfig({
  plugins: [
    vue(),
    createHtmlPlugin({
      inject: {
        data: {
  ${vuePartials}
        },
      },
    }),
  ],
})`;
};
