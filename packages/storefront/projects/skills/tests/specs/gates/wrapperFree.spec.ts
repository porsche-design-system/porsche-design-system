import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { WRAPPER_REQUESTS_PREFIX } from '../../helpers/recordWrapperRequests';

/**
 * `build:skills` runs before the framework wrappers are built, so nothing it loads may request one. It loads the
 * generators and renders every page of the Storefront under the runtime of the build, in a process of its own, and
 * fails on any request for `@porsche-design-system/components-{js,angular,react,vue}`.
 */
const SKILLS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** The hook `build:skills` registers for the MDX it loads. */
const BUILD_HOOK = '@porsche-design-system/docs-components/register';

/** Runs `code` under the runtime of `build:skills` and returns the wrapper requests it made. */
const getWrapperRequests = (code: string): string[] => {
  const output = execFileSync(
    process.execPath,
    ['--import', 'tsx', '--import', BUILD_HOOK, '--import', './tests/helpers/recordWrapperRequests.ts', '--eval', code],
    { cwd: SKILLS_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const line = output.split('\n').find((entry) => entry.startsWith(WRAPPER_REQUESTS_PREFIX));
  if (!line) {
    throw new Error(`No wrapper requests were recorded:\n${output}`);
  }
  return JSON.parse(line.slice(WRAPPER_REQUESTS_PREFIX.length));
};

describe('build:skills', () => {
  // Every framework: a skill leaves out the pages written for another one, such as the guide of Vue in the skill of React.
  it('loads the generators and renders the pages of the Storefront and the instructions of the knowledge skill of every framework without requesting a framework wrapper', () => {
    expect(
      getWrapperRequests(
        [
          "require('./src/generators');",
          "const { resolveOutput } = require('@porsche-design-system/docs-components/markdown');",
          "const { FRAMEWORKS } = require('@porsche-design-system/shared');",
          "const { knowledgeSkillOutput } = require('../../src/outputs/knowledgeSkill');",
          "const { getKnowledgeSources } = require('./src/knowledge/write');",
          "const instructions = require('node:path').resolve('src/knowledge/SKILL.mdx');",
          'const sources = getKnowledgeSources();',
          'Promise.all(FRAMEWORKS.map((framework) =>',
          "  resolveOutput(knowledgeSkillOutput(framework, '0.0.0', instructions), sources, { version: '0.0.0' })",
          ')).catch((error) => { console.error(error); process.exit(1); });',
        ].join('\n')
      )
    ).toEqual([]);
  }, 240_000);

  it.each([
    [
      'import',
      '@porsche-design-system/components-react/ssr',
      "import('@porsche-design-system/components-react/ssr').catch(() => {})",
    ],
    [
      'require',
      '@porsche-design-system/components-vue',
      "try { require('@porsche-design-system/components-vue') } catch {}",
    ],
  ])(
    'would notice a wrapper requested by %s',
    (_, specifier, code) => {
      expect(getWrapperRequests(code)).toContainEqual(expect.stringMatching(new RegExp(`^${specifier} ← .*eval`)));
    },
    60_000
  );
});
