import { camelCase } from 'change-case';
import type { PartialLocation, PartialParam, Partials } from '@/models/partials';
import { formatPartialCall } from '@/utils/partials/formatPartialParams';

const partialImportPath = '@porsche-design-system/components-vue/partials';

const getDataKey = (name: Partials) => camelCase(name.replace('get', ''));

/** The entry of the injected data that calls the partial, the one line of the usage that changes with its options. */
export const getVuePartialLine = (name: Partials, params: PartialParam[]) =>
  `${getDataKey(name)}: require('${partialImportPath}').${formatPartialCall(name, params)},`;

export const getVuePartialExample = (name: Partials, location: PartialLocation, params: PartialParam[]) =>
  `<!-- prerequisite -->
<!-- docs: https://github.com/vbenjs/vite-plugin-html -->
npm install --save-dev vite-plugin-html

<!-- index.html -->
<${location}>
  <%- ${getDataKey(name)} %>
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
          ${getVuePartialLine(name, params)}
        },
      },
    }),
  ],
})`;
