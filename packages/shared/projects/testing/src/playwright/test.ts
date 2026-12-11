import { test as base } from '@playwright/test';
import {
  type CollectedMessage,
  findUnexpectedConsole,
  findUnexpectedPageErrors,
  formatUnexpectedConsole,
} from './consoleGuard';
import {
  type ExternalRequestsOptions,
  externalImageStub,
  externalUrlPattern,
  resolveExternalRequest,
} from './externalRequests';
import { snapshotRecorderFixture } from './snapshotRecorder';

export type TestOptions = {
  /** `false` switches request routing off. Only the smoke suite does. Default `{}`. */
  externalRequests: ExternalRequestsOptions | false;
  /** Console errors, warnings and page errors the test expects. Default `[]`. */
  expectedConsole: RegExp[];
  /** 'on' leaves the components' own transition and animation durations in place. Default 'off'. */
  motion: 'off' | 'on';
};

export const test = base.extend<
  TestOptions & { requestRouting: void; consoleGuard: void; motionSwitch: void; snapshotRecorder: void }
>({
  externalRequests: [{}, { option: true }],
  expectedConsole: [[], { option: true }],
  motion: ['off', { option: true }],
  motionSwitch: [
    async ({ context, motion }, use) => {
      const durations = motion === 'off' ? '--p-transition-duration: 0s; --p-animation-duration: 0s;' : '';
      await context.addInitScript((rule) => {
        const adopt = () => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(rule);
          document.adoptedStyleSheets.push(sheet);
        };
        adopt();
        const initialDocument = document;
        // Firefox runs this on an iframe's empty first document, then swaps in the real one under the same window.
        window.addEventListener(
          'DOMContentLoaded',
          () => {
            if (document !== initialDocument) {
              adopt();
            }
          },
          { once: true }
        );
      }, `:root { ${durations} --p-temporary-spinner-stroke-dasharray: 40; --p-temporary-toast-skip-timeout: true; }`);
      await use();
    },
    { auto: true },
  ],
  requestRouting: [
    async ({ context, externalRequests }, use) => {
      const abortedUrls: string[] = [];
      if (externalRequests !== false) {
        await context.route(externalUrlPattern, async (route) => {
          const request = route.request();
          const outcome = resolveExternalRequest(request.url(), request.resourceType(), externalRequests);
          switch (outcome.action) {
            case 'cdn':
              try {
                await route.fulfill({ response: await route.fetch({ url: outcome.url }) });
              } catch {
                // The local CDN may not run, and a closed context rejects the abort too.
                await route.abort().catch(() => {});
              }
              return;
            case 'stub':
              return route.fulfill(outcome.reply);
            case 'allow':
              return route.continue();
            case 'image':
              return route.fulfill({ contentType: 'image/svg+xml', body: externalImageStub });
            case 'abort':
              abortedUrls.push(request.url());
              return route.abort();
          }
        });
      }

      await use();

      await context.unrouteAll({ behavior: 'ignoreErrors' });
      // The console guard cannot report an abort reliably, as each browser logs it differently.
      if (abortedUrls.length) {
        throw new Error(`Aborted external requests\n${abortedUrls.join('\n')}`);
      }
    },
    { auto: true },
  ],
  consoleGuard: [
    async ({ context, expectedConsole }, use) => {
      const messages: CollectedMessage[] = [];
      const pageErrors: string[] = [];
      context.on('console', (message) =>
        messages.push({ type: message.type(), text: message.text(), url: message.location().url })
      );
      context.on('weberror', (webError) => pageErrors.push(webError.error().message));

      await use();

      const unexpected = findUnexpectedConsole(messages, expectedConsole);
      const unexpectedPageErrors = findUnexpectedPageErrors(pageErrors, expectedConsole);
      if (unexpected.length || unexpectedPageErrors.length) {
        throw new Error(formatUnexpectedConsole(unexpected, unexpectedPageErrors));
      }
    },
    { auto: true },
  ],
  snapshotRecorder: [snapshotRecorderFixture, { auto: true }],
});
