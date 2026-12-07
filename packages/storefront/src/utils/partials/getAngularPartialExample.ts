import type { PartialLocation, PartialParam, Partials } from '@/models/partials';
import { formatPartialCall } from '@/utils/partials/formatPartialParams';

const partialImportPath = '@porsche-design-system/components-angular/partials';

/** The line of the script that calls the partial, the one line of the usage that changes with its options. */
export const getAngularPartialLine = (name: Partials, params: PartialParam[]) =>
  `const partialContent = ${formatPartialCall(name, params)};`;

export const getAngularPartialExample = (name: Partials, location: PartialLocation, params: PartialParam[]) =>
  `<!-- prerequisite -->
<!-- docs: https://github.com/just-jeb/angular-builders/tree/master/packages/custom-webpack#index-transform -->
npm install --save-dev @angular-builders/custom-webpack

<!-- angular.json -->
...
"architect": {
  "build": {
-   "builder": "@angular-devkit/build-angular:browser",
+   "builder": "@angular-builders/custom-webpack:browser",
    "options": {
      "outputPath": "dist/components-angular",
+     "indexTransform": "./scripts/injectPartials.ts",
    }
  }
  "serve": {
-   "builder": "@angular-devkit/build-angular:dev-server",
+   "builder": "@angular-builders/custom-webpack:dev-server",

<!-- ./scripts/injectPartials.ts -->
import type { TargetOptions } from '@angular-builders/custom-webpack';
import { ${name} } from '${partialImportPath}';

export default (targetOptions: TargetOptions, indexHtml: string): string => {
  ${getAngularPartialLine(name, params)}

  return indexHtml.replace(/<\\/${location}>/, \`\${partialContent}$&\`);
};`;
