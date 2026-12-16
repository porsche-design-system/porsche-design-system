import { describe, expect, it, vi } from 'vitest';
import { CANVAS_BACKGROUNDS, skipTransition } from './canvas-utils';

describe('CANVAS_BACKGROUNDS', () => {
  it('should list supported background values', () => {
    expect(CANVAS_BACKGROUNDS).toStrictEqual(['canvas', 'surface']);
  });
});

describe('skipTransition()', () => {
  it('should force a style recalculation while the transition is off and restore the transition afterwards', () => {
    const el = document.createElement('div');
    const transitionDuringRecalculation: string[] = [];
    vi.spyOn(el, 'getBoundingClientRect').mockImplementation(() => {
      transitionDuringRecalculation.push(el.style.transition);
      return new DOMRect();
    });

    skipTransition(el);

    expect(transitionDuringRecalculation).toStrictEqual(['none']);
    expect(el.style.transition).toBe('');
  });

  it('should not throw for an element that is not rendered yet', () => {
    expect(() => skipTransition(undefined)).not.toThrow();
  });
});
