import { expect, test } from 'vitest';

test('kept', () => {
  expect('kept value').toMatchSnapshot();
});
