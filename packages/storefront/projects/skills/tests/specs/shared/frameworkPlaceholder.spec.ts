import { FRAMEWORKS, getWrapperPackageName } from '@porsche-design-system/shared';
import { resolveFrameworkPlaceholder } from '@skills/shared/frameworkPlaceholder';
import { describe, expect, it } from 'vitest';

describe('resolveFrameworkPlaceholder', () => {
  it('substitutes the package placeholder with the concrete framework package', () => {
    for (const framework of FRAMEWORKS) {
      const resolved = resolveFrameworkPlaceholder(
        "@import '@porsche-design-system/components-{js|angular|react|vue}/scss';",
        framework
      );
      expect(resolved).toBe(`@import '${getWrapperPackageName(framework)}/scss';`);
    }
  });

  it('drops the obsolete "Replace … with your framework" instruction line', () => {
    const input = [
      '```css',
      '/* Replace {js|angular|react|vue} with your framework, e.g. components-react */',
      "@import '@porsche-design-system/components-{js|angular|react|vue}';",
      '```',
    ].join('\n');
    const resolved = resolveFrameworkPlaceholder(input, 'react');
    expect(resolved).toBe(['```css', "@import '@porsche-design-system/components-react';", '```'].join('\n'));
  });

  it('resolves a placeholder that names a part of the frameworks, in any order, for those it names', () => {
    const input = [
      '/* Replace {js|react|vue} with your framework, e.g. components-react */',
      "@import '@porsche-design-system/components-{js|react|vue}';",
      'Update `@porsche-design-system/components-{js|react|angular|vue}` regularly.',
    ].join('\n');

    expect(resolveFrameworkPlaceholder(input, 'vue')).toBe(
      [
        "@import '@porsche-design-system/components-vue';",
        'Update `@porsche-design-system/components-vue` regularly.',
      ].join('\n')
    );
    expect(resolveFrameworkPlaceholder(input, 'angular')).toBe(
      [
        '/* Replace {js|react|vue} with your framework, e.g. components-react */',
        "@import '@porsche-design-system/components-{js|react|vue}';",
        'Update `@porsche-design-system/components-angular` regularly.',
      ].join('\n')
    );
  });

  it('leaves braces that are no placeholder of frameworks', () => {
    const md = 'A union `{a|b}`, a set `{js}` and an object `{ js | react }`.';
    expect(resolveFrameworkPlaceholder(md, 'vanilla-js')).toBe(md);
  });

  it('is a no-op on content without the placeholder', () => {
    const md = 'Plain prose with `@porsche-design-system/components-react` already resolved.';
    expect(resolveFrameworkPlaceholder(md, 'react')).toBe(md);
  });
});
