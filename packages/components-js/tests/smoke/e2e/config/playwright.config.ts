import { defineConfig, devices } from '@playwright/test';
import { playwrightConfigE2E } from '@porsche-design-system/testing';
import type { TestOptions } from '@porsche-design-system/testing/playwright';

// NOTE: cdn.ui.porsche.cn (Tencent EdgeOne) has a bot-protection rule that
// returns 403 (with no CORS headers) for requests where User-Agent or the
// sec-ch-ua Client Hints contain "HeadlessChrome". We override both so the
// .cn smoke test reaches the real asset response.
const realChromeUserAgent =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36';
const realChromeSecChUa = '"Google Chrome";v="147", "Chromium";v="147", "Not.A/Brand";v="8"';

export default defineConfig<TestOptions>({
  ...playwrightConfigE2E,
  testMatch: '**.smoke.ts',
  use: {
    ...playwrightConfigE2E.use,
    externalRequests: false,
    // The smoke pages never loaded the shared motion stylesheet, so they keep the components' own motion.
    motion: 'on',
  },
  projects: [
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        userAgent: realChromeUserAgent,
        extraHTTPHeaders: {
          'sec-ch-ua': realChromeSecChUa,
        },
      },
    },
  ],
});
