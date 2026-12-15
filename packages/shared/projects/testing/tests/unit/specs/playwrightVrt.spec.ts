import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { playwrightConfigVRT, type VrtBaselineFolder, vrtSnapshotPathTemplate } from '../../../src/playwright.vrt';

describe('vrtSnapshotPathTemplate()', () => {
  it('should end in the project name by default', () => {
    expect(vrtSnapshotPathTemplate()).toBe('{testDir}/__screenshots__/{arg}--{projectName}{ext}');
  });

  it('should be the template of playwrightConfigVRT', () => {
    expect(playwrightConfigVRT.snapshotPathTemplate).toBe(vrtSnapshotPathTemplate());
  });

  it('should end in a fixed project when one is passed', () => {
    expect(vrtSnapshotPathTemplate({ project: 'safari' })).toBe('{testDir}/__screenshots__/{arg}--safari{ext}');
  });

  it.each<[VrtBaselineFolder, string]>([
    ['components-js', '/packages/components-js/tests/vrt/specs/__screenshots__/{arg}--{projectName}{ext}'],
    ['nextjs', '/packages/components-react/projects/nextjs/tests/vrt/specs/__screenshots__/{arg}--{projectName}{ext}'],
  ])('should point at an existing baseline folder for %s', (baselinesFrom, ending) => {
    const template = vrtSnapshotPathTemplate({ baselinesFrom });

    expect(path.isAbsolute(template)).toBe(true);
    expect(template.endsWith(ending)).toBe(true);
    expect(fs.existsSync(path.dirname(template))).toBe(true);
  });
});
