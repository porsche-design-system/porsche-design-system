import { describe, it } from 'vitest';
import { validateCssAndMatchSnapshot } from '../../../tests/unit/helpers';
import { getComponentCss } from './carousel-styles';

describe('getComponentCss()', () => {
  it.each<Parameters<typeof getComponentCss>>([
    [true, true, true, false, 'x-large', 'basic', true, true, 'start', true, 'auto', undefined, false, false],
    [true, true, true, false, 'xx-large', 'basic', true, false, 'start', false, 'auto', undefined, false, false],
    [true, true, false, false, 'xx-large', 'basic', true, false, 'start', true, 'center', undefined, false, false],
    [true, false, true, false, 'x-large', 'basic', false, true, 'start', true, 'auto', undefined, false, false],
    [false, true, true, false, 'xx-large', 'basic', false, true, 'start', true, 'auto', undefined, false, false],
    [false, false, true, false, 'x-large', 'basic', true, false, 'center', true, 'start', undefined, false, false],
    [false, false, true, false, 'xx-large', 'basic', true, true, 'center', true, 'center', undefined, false, false],
    [true, true, true, false, 'x-large', 'basic', false, false, 'center', true, 'auto', undefined, false, false],
    [true, true, true, false, 'xx-large', 'extended', true, true, 'center', true, 'auto', undefined, false, false],
    [true, false, true, false, 'x-large', 'extended', false, false, 'center', true, 'auto', undefined, false, false],
    [
      false,
      true,
      true,
      false,
      'xx-large',
      'extended',
      { base: false, xs: true, s: false, m: true, l: false, xl: true },
      true,
      'center',
      true,
      'auto',
      undefined,
      false,
      false,
    ],
    [false, false, true, false, 'x-large', 'extended', true, false, 'start', true, 'auto', undefined, false, false],
    [false, false, true, false, 'xx-large', 'extended', false, true, 'start', true, 'auto', undefined, false, false],
    [
      true,
      true,
      true,
      false,
      'x-large',
      'extended',
      { base: false, xs: true, s: false, m: true, l: false, xl: true },
      false,
      'start',
      true,
      'auto',
      undefined,
      false,
      false,
    ],
    [false, false, false, false, 'x-large', 'basic', true, false, 'start', true, 'auto', 'canvas', false, false],
    [false, false, false, false, 'x-large', 'basic', true, true, 'start', true, 'auto', 'surface', true, false],
    [false, false, false, false, 'x-large', 'basic', true, false, 'start', true, 'auto', 'frosted', false, true],
    [false, true, true, false, 'x-large', 'basic', false, false, 'start', true, 'auto', 'frosted', true, true],
    [false, false, false, false, 'x-large', 'basic', false, false, 'start', false, 'auto', 'surface', false, true],
    [
      false,
      false,
      false,
      false,
      'x-large',
      'basic',
      { base: false, xs: true, s: false, m: true, l: false, xl: true },
      false,
      'start',
      true,
      'auto',
      'canvas',
      true,
      true,
    ],
  ])(
    'should return correct css for gradientColor: %s, hasHeading: %s, hasDescription: %s, hasControlsSlot: %s, headingSize: %s, width: %s, hasPagination: %j, isInfinitePagination: %s, alignHeader: %s, hasNavigation: %s, alignControls: %s, controlsBackground: %s, isCompact: %s and hasRail: %s',
    (...args) => {
      validateCssAndMatchSnapshot(getComponentCss(...args));
    }
  );
});
