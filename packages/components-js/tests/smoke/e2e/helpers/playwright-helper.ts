import { type Page } from '@playwright/test';
import * as fs from 'fs';

export const setContentWithDesignSystem = async (
  page: Page,
  content: string,
  cdn: 'auto' | 'cn' = 'auto',
  headContent?: string
): Promise<void> => {
  // inject the web components manager inline
  const indexJsFile = require.resolve('@porsche-design-system/components-js');
  const indexJsCode = fs.readFileSync(indexJsFile, 'utf8');

  // The page is navigated to, not set with `page.setContent()`: that writes the document from Playwright's isolated
  // world, and Chromium does not use a preload of the page for a script that was requested from another world.
  const url = 'https://porsche.com/';
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!DOCTYPE html>
<html>
  <head>
    <script type="text/javascript">${indexJsCode || ''}</script>
    ${headContent || ''}
  </head>
  <body>
    <script type="text/javascript">
      PORSCHE_DESIGN_SYSTEM_CDN = '${cdn}';
      porscheDesignSystem.load();
    </script>
    ${content || ''}
  </body>
</html>`,
    })
  );
  await page.goto(url, { waitUntil: 'networkidle' });
};
