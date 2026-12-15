import { type Page } from '@playwright/test';
import type { Components } from '@porsche-design-system/components';
import { expect, test } from '@porsche-design-system/testing/playwright';
import {
  addEventListener,
  getEventSummary,
  getFormDataValue,
  getHTMLAttributes,
  getLifecycleStatus,
  setContentWithDesignSystem,
  setProperty,
  skipInBrowsers,
  waitForStencilLifecycle,
} from '../helpers';

const getHost = (page: Page) => page.locator('p-input-date');
const getFieldset = (page: Page) => page.locator('fieldset');
const getInputDate = (page: Page) => page.locator('p-input-date input');
const getInputDateShowPickerButton = (page: Page) => page.locator('p-input-date p-button-pure');
const getInputDateWrapper = (page: Page) => page.locator('p-input-date .wrapper');
const getLabel = (page: Page) => page.locator('p-input-date label');
const getForm = (page: Page) => page.locator('form');

type InitOptions = {
  props?: Components.PInputDate;
  useSlottedLabel?: boolean;
  useSlottedDescription?: boolean;
  useSlottedMessage?: boolean;
  isWithinForm?: boolean;
  markupBefore?: string;
  markupAfter?: string;
};

const initInputDate = (page: Page, opts?: InitOptions): Promise<void> => {
  const {
    props = {},
    useSlottedLabel = false,
    useSlottedDescription = false,
    useSlottedMessage = false,
    isWithinForm = false,
    markupBefore = '',
    markupAfter = '',
  } = opts || {};

  const link = '<a href="#" onclick="return false;">link</a>';
  const slottedLabel = useSlottedLabel ? `<span slot="label">Label with a ${link}</span>` : '';
  const slottedDescription = useSlottedDescription ? `<span slot="description">Description with a ${link}</span>` : '';
  const slottedMessage = useSlottedMessage ? `<span slot="message">Message with a ${link}</span>` : '';

  const markup = `${markupBefore}<p-input-date ${getHTMLAttributes(props)}>
      ${slottedLabel}
      ${slottedDescription}
      ${slottedMessage}
    </p-input-date>${markupAfter}`;

  return setContentWithDesignSystem(page, isWithinForm ? `<form onsubmit="return false;">${markup}</form>` : markup);
};

test.describe('value', () => {
  test('should sync value with input value', async ({ page }) => {
    const testValue = '2018-07-22';
    await initInputDate(page, { props: { name: 'some-name', value: testValue } });
    const host = getHost(page);
    const inputDate = getInputDate(page);

    await expect(host).toHaveJSProperty('value', testValue);
    await expect(inputDate).toHaveJSProperty('value', testValue);
    await expect(inputDate).toHaveValue(testValue);
  });

  test('should sync value with slotted content when typing', async ({ page }) => {
    await initInputDate(page);
    const host = getHost(page);
    const inputDate = getInputDate(page);
    await expect(host).toHaveJSProperty('value', '');
    await expect(inputDate).toHaveJSProperty('value', '');

    const testInput = '2018-07-22';

    await inputDate.fill(testInput);
    await waitForStencilLifecycle(page);

    await expect(host).toHaveJSProperty('value', testInput);
    await expect(inputDate).toHaveJSProperty('value', testInput);
  });

  test('should sync slotted content with value when changed programmatically', async ({ page }) => {
    await initInputDate(page);
    const host = getHost(page);
    const inputDate = getInputDate(page);
    await expect(host).toHaveJSProperty('value', '');
    await expect(inputDate).toHaveJSProperty('value', '');

    const testInput = '2018-07-22';

    await setProperty(host, 'value', testInput);
    await waitForStencilLifecycle(page);

    await expect(host).toHaveJSProperty('value', testInput);
    await expect(inputDate).toHaveJSProperty('value', testInput);
    await expect(inputDate).toHaveValue(testInput);
  });

  test('should allow controlled input via programmatic value updates in input listener', async ({ page }) => {
    await initInputDate(page, { props: { name: 'some-name' } });
    const host = getHost(page);
    const inputDate = getInputDate(page);

    await expect(host).toHaveJSProperty('value', '');
    await expect(inputDate).toHaveValue('');

    // Add input event listener that always sets value to '2018-07-22'
    await page.evaluate(() => {
      const hostElement = document.querySelector('p-input-date');
      if (!hostElement) throw new Error('p-input-date not found');
      hostElement.addEventListener('input', () => {
        hostElement.value = '2018-07-22';
      });
    });

    await inputDate.focus();
    await expect(inputDate).toBeFocused();

    await inputDate.fill('2019-08-23');
    // Value is overwritten in the input event listener
    await expect(host).toHaveJSProperty('value', '2018-07-22');
    await expect(inputDate).toHaveValue('2018-07-22');

    await inputDate.fill('2014-02-27');
    // Value is overwritten in the input event listener
    await expect(host).toHaveJSProperty('value', '2018-07-22');
    await expect(inputDate).toHaveValue('2018-07-22');
  });
});

test.describe('aria', () => {
  test('should forward `aria` prop to the native input', async ({ page }) => {
    await initInputDate(page, {
      props: {
        name: 'field',
        aria: {
          'aria-label': 'Accessible name',
          'aria-description': 'Accessible description',
        },
      },
    });
    const input = getInputDate(page);
    await expect(input).toHaveAttribute('aria-label', 'Accessible name');
    await expect(input).toHaveAttribute('aria-description', 'Accessible description');
  });
});

test.describe('form', () => {
  test('should include name & value in FormData submit', async ({ page }) => {
    const name = 'name';
    const value = '2018-07-22';
    await initInputDate(page, {
      props: { name, value },
      isWithinForm: true,
      markupAfter: '<button type="submit">Submit</button>',
    });
    const form = getForm(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await page.locator('button[type="submit"]').click();

    expect((await getEventSummary(form, 'submit')).counter).toBe(1);
    expect(await getFormDataValue(form, name)).toBe(value);
  });

  test('should include name & value in FormData submit if outside of form', async ({ page }) => {
    const name = 'name';
    const value = '2018-07-22';
    const formId = 'myForm';
    await initInputDate(page, {
      props: { name, value, form: formId },
      markupBefore: `<form id="myForm" onsubmit="return false;"><button type="submit">Submit</button></form>`,
    });
    const form = getForm(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await page.locator('button[type="submit"]').click();

    expect((await getEventSummary(form, 'submit')).counter).toBe(1);
    expect(await getFormDataValue(form, name)).toBe(value);
  });

  test('should prevent form submission if the required field is empty', async ({ page }) => {
    const name = 'name';
    const value = '';
    const required = true;
    await initInputDate(page, {
      props: { name, value, required },
      isWithinForm: true,
      markupAfter: '<button type="submit">Submit</button>',
    });
    const form = getForm(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await page.locator('button[type="submit"]').click();
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);
  });

  test('should submit form after dynamically setting `required` to false on an initially required, empty input', async ({
    page,
  }) => {
    const name = 'name';
    const value = '';
    const required = true;
    await initInputDate(page, {
      props: { name, value, required },
      isWithinForm: true,
      markupAfter: '<button type="submit">Submit</button>',
    });
    const form = getForm(page);
    const host = getHost(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await setProperty(host, 'required', false);
    await waitForStencilLifecycle(page);

    await page.locator('button[type="submit"]').click();
    expect((await getEventSummary(form, 'submit')).counter).toBe(1);
  });

  test('should submit form after reset if the required input was initially not empty', async ({ page }) => {
    const name = 'name';
    const value = '2018-07-22';
    const required = true;
    await initInputDate(page, {
      props: { name, value, required },
      isWithinForm: true,
      markupAfter: `
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      `,
    });
    const form = getForm(page);
    const inputDate = getInputDate(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await inputDate.fill('');
    await waitForStencilLifecycle(page);

    await page.locator('button[type="reset"]').click();
    await page.locator('button[type="submit"]').click();
    expect((await getEventSummary(form, 'submit')).counter).toBe(1);
  });

  test('should prevent form submission after reset if the input-date is required and was initially empty', async ({
    page,
  }) => {
    const name = 'name';
    const value = '';
    const required = true;
    await initInputDate(page, {
      props: { name, value, required },
      isWithinForm: true,
      markupAfter: `
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      `,
    });
    const form = getForm(page);
    const inputDate = getInputDate(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await inputDate.fill('2018-07-22');
    await waitForStencilLifecycle(page);

    await page.locator('button[type="reset"]').click();
    await page.locator('button[type="submit"]').click();
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);
  });

  test('should reset input-date value to its initial value on form reset', async ({ page }) => {
    const name = 'name';
    const value = '2018-07-22';
    const newValue = '2020-03-12';
    const host = getHost(page);
    const inputDate = getInputDate(page);
    await initInputDate(page, {
      props: { name, value },
      isWithinForm: true,
      markupAfter: `
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      `,
    });
    const form = getForm(page);

    await addEventListener(form, 'submit');
    expect((await getEventSummary(form, 'submit')).counter).toBe(0);

    await inputDate.fill(newValue);
    await inputDate.press('Tab');
    await waitForStencilLifecycle(page);

    await expect(host).toHaveJSProperty('value', newValue);
    await expect(inputDate).toHaveValue(newValue);

    await page.locator('button[type="reset"]').click();

    await expect(host).toHaveJSProperty('value', value);
    await expect(inputDate).toHaveValue(value);

    await page.locator('button[type="submit"]').click(); // Check if ElementInternal value was reset as well

    expect((await getEventSummary(form, 'submit')).counter).toBe(1);
    expect(await getFormDataValue(form, name)).toBe(value);
  });

  test('should disable input-date if within disabled fieldset', async ({ page }) => {
    const name = 'name';
    const value = '2018-07-22';
    const host = getHost(page);
    await initInputDate(page, {
      props: { name, value },
      isWithinForm: true,
      markupBefore: `<fieldset disabled>`,
      markupAfter: `</fieldset>`,
    });

    await expect(host).toHaveJSProperty('disabled', true);
  });

  test('should sync disabled state with fieldset when updated programmatically', async ({ page }) => {
    await initInputDate(page, {
      isWithinForm: true,
      markupBefore: `<fieldset disabled>`,
      markupAfter: `</fieldset>`,
    });
    const host = getHost(page);
    const inputDate = getInputDate(page);
    const fieldset = getFieldset(page);
    await expect(fieldset).toHaveJSProperty('disabled', true);
    await expect(host).toHaveJSProperty('disabled', true);
    await expect(inputDate).toHaveJSProperty('disabled', true);

    await setProperty(fieldset, 'disabled', false);
    await waitForStencilLifecycle(page);

    await expect(fieldset).toHaveJSProperty('disabled', false);
    await expect(host).toHaveJSProperty('disabled', false);
    await expect(inputDate).toHaveJSProperty('disabled', false);
  });

  test.describe('implicit form submission on enter key', () => {
    test('should implicit submit form on enter when there is a p-button type submit', async ({ page }) => {
      await initInputDate(page, {
        isWithinForm: true,
        markupAfter: `<p-button type="submit">Submit</p-button>`,
      });

      const inputDate = getInputDate(page);
      const form = getForm(page);

      await addEventListener(form, 'submit');
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);

      await inputDate.click();
      await expect(inputDate).toBeFocused();

      await page.keyboard.press('Enter');
      await waitForStencilLifecycle(page);
      expect((await getEventSummary(form, 'submit')).counter).toBe(1);
    });

    test('should implicit submit form on enter when there is a native button type submit', async ({ page }) => {
      await initInputDate(page, {
        isWithinForm: true,
        markupAfter: `<button type="submit">Submit</button>`,
      });

      const inputDate = getInputDate(page);
      const form = getForm(page);

      await addEventListener(form, 'submit');
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);

      await inputDate.click();
      await expect(inputDate).toBeFocused();

      await page.keyboard.press('Enter');
      await waitForStencilLifecycle(page);
      expect((await getEventSummary(form, 'submit')).counter).toBe(1);
    });

    test('should implicit submit form on enter when there is no submit button only if the browser renders type date as a text field', async ({
      page,
    }) => {
      await initInputDate(page, {
        isWithinForm: true,
      });

      const inputDate = getInputDate(page);
      const form = getForm(page);
      // like a native input: browsers without a date picker render it as a text field, which submits
      const isRenderedAsTextField = await page.evaluate(() => {
        const input = document.createElement('input');
        input.setAttribute('type', 'date');
        return input.type === 'text';
      });

      await addEventListener(form, 'submit');
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);

      await inputDate.click();
      await expect(inputDate).toBeFocused();

      await page.keyboard.press('Enter');
      await waitForStencilLifecycle(page);
      expect((await getEventSummary(form, 'submit')).counter).toBe(isRenderedAsTextField ? 1 : 0);
    });

    test('should not implicit submit form on enter when there is no submit button and a native input type text', async ({
      page,
    }) => {
      await initInputDate(page, {
        isWithinForm: true,
        markupAfter: `<input name="some-input" type="text" />`,
      });

      const inputDate = getInputDate(page);
      const form = getForm(page);

      await addEventListener(form, 'submit');
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);

      await inputDate.click();
      await expect(inputDate).toBeFocused();

      await page.keyboard.press('Enter');
      await waitForStencilLifecycle(page);
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);
    });

    test('should not implicit submit form on enter when there is no submit button and a p-input-text', async ({
      page,
    }) => {
      await initInputDate(page, {
        isWithinForm: true,
        markupAfter: `<p-input-text name="some-input" />`,
      });

      const inputDate = getInputDate(page);
      const form = getForm(page);

      await addEventListener(form, 'submit');
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);

      await inputDate.click();
      await expect(inputDate).toBeFocused();

      await page.keyboard.press('Enter');
      await waitForStencilLifecycle(page);
      expect((await getEventSummary(form, 'submit')).counter).toBe(0);
    });
  });

  test('should not set validity when disabled and throw no errors', async ({ page }) => {
    await initInputDate(page, {
      isWithinForm: true,
      props: {
        name: 'some-name',
        required: true,
        disabled: true,
      },
    });

    await waitForStencilLifecycle(page);
  });

  test('should not set validity when readonly and throw no errors', async ({ page }) => {
    await initInputDate(page, {
      isWithinForm: true,
      props: {
        name: 'some-name',
        required: true,
        readOnly: true,
      },
    });

    await waitForStencilLifecycle(page);
  });
});

test.describe('focus state', () => {
  test('should focus input-date when label is clicked', async ({ page }) => {
    await initInputDate(page, { props: { name: 'some-name', label: 'Some label' } });
    const label = getLabel(page);
    const inputDate = getInputDate(page);

    await expect(inputDate).not.toBeFocused();

    await label.click();
    await expect(inputDate).toBeFocused();
  });

  // WebKit on Linux, which CI runs, does not change the value of a date field with ArrowUp
  skipInBrowsers(['webkit'], () => {
    // unlike the text inputs, the segmented field was not affected by #3891, this keeps it that way
    test('should keep focus and keyboard editing when label is clicked multiple times', async ({ page }) => {
      await initInputDate(page, { props: { name: 'some-name', label: 'Some label', value: '2026-01-15' } });
      const label = getLabel(page);
      const inputDate = getInputDate(page);

      // which segment ArrowUp increments differs per browser, so only a change of the value is asserted
      await label.click();
      await page.keyboard.press('ArrowUp');
      await expect(inputDate).not.toHaveValue('2026-01-15');
      const valueAfterFirstClick = await inputDate.inputValue();

      await label.click();
      await expect(inputDate).toBeFocused();

      await page.keyboard.press('ArrowUp');
      await expect(inputDate).not.toHaveValue(valueAfterFirstClick);
    });
  });

  test('should focus input-date when host is focused', async ({ page }) => {
    await initInputDate(page);
    const host = getHost(page);
    const inputDate = getInputDate(page);

    await expect(inputDate).not.toBeFocused();
    // Test skipped because Playwright can only evaluate RGB colors, not RGBA.
    // await expect(inputDateWrapper).toHaveCSS('border-color', 'rgb(107, 109, 112)');

    await host.focus();
    await waitForStencilLifecycle(page);
    await expect(inputDate).toBeFocused();
    // Test skipped because Playwright can only evaluate RGB colors, not RGBA.
    // await expect(inputDateWrapper).toHaveCSS('border-color', 'rgb(1, 2, 5)');
  });

  test('should keep focus when switching to loading state', async ({ page }) => {
    await initInputDate(page, { props: { name: 'Some name', label: 'Some label' } });
    const host = getHost(page);
    const inputDate = getInputDate(page);

    await expect(host).not.toBeFocused();
    await expect(inputDate).not.toBeFocused();

    await page.keyboard.press('Tab');

    await expect(host).toBeFocused();
    await expect(inputDate).toBeFocused();

    await setProperty(host, 'loading', true);

    await expect(host).toBeFocused();
    await expect(inputDate).toBeFocused();
  });
});

test.describe('Event', () => {
  skipInBrowsers(['firefox', 'webkit'], () => {
    test('should trigger a change event when input-date value is modified and focus is lost', async ({ page }) => {
      await initInputDate(page);
      const host = getHost(page);
      const inputDate = getInputDate(page);

      await addEventListener(host, 'change');
      expect((await getEventSummary(host, 'change')).counter).toBe(0);

      await inputDate.fill('2018-07-22');
      await inputDate.press('Tab');
      await waitForStencilLifecycle(page);

      expect((await getEventSummary(host, 'change')).counter).toBe(1);
    });
    test('should trigger a blur event when the input-date loses focus', async ({ page }) => {
      await initInputDate(page);
      const inputDate = getInputDate(page);
      const host = getHost(page);

      await addEventListener(host, 'blur');
      expect((await getEventSummary(host, 'blur')).counter).toBe(0);

      await inputDate.click();

      // Press Tab three times to cycle through the three internal segments of the native date input:
      // day, month, and year — each is a separate tabbable field in most browsers.
      await inputDate.press('Tab');
      await inputDate.press('Tab');
      await inputDate.press('Tab');
      await waitForStencilLifecycle(page);

      expect((await getEventSummary(host, 'blur')).counter).toBe(1);
    });
  });
  test('should trigger an input event each time the input-date value is changed', async ({ page }) => {
    await initInputDate(page);
    const inputDate = getInputDate(page);
    const host = getHost(page);

    await addEventListener(host, 'input');
    expect((await getEventSummary(host, 'input')).counter).toBe(0);

    await inputDate.fill('2018-07-22');
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'input')).counter).toBe(1);
  });
});

// Test skipped because Playwright can only evaluate RGB colors, not RGBA.
test.skip('hover state', () => {
  skipInBrowsers(['firefox', 'webkit']);
  const defaultBorderColor = 'rgb(107, 109, 112)';
  const hoverBorderColor = 'rgb(1, 2, 5)';

  test('should show hover state on input-date when label is hovered', async ({ page }) => {
    await initInputDate(page, { props: { name: 'some-name', label: 'Some label' } });
    await page.mouse.move(0, 300); // avoid potential hover initially
    const label = getLabel(page);
    const inputDate = getInputDate(page);
    const inputDateWrapper = getInputDateWrapper(page);

    await expect(inputDateWrapper).toHaveCSS('border-color', defaultBorderColor);
    await inputDate.hover();

    await expect(inputDateWrapper).toHaveCSS('border-color', hoverBorderColor);

    await page.mouse.move(0, 300); // undo hover
    await expect(inputDateWrapper).toHaveCSS('border-color', defaultBorderColor);

    await label.hover();
    await expect(inputDateWrapper).toHaveCSS('border-color', hoverBorderColor);
  });
});

test.describe('lifecycle', () => {
  skipInBrowsers(['firefox', 'webkit']);
  test('should work without unnecessary round trips on init', async ({ page }) => {
    await initInputDate(page, {
      props: { name: 'some-name', state: 'error' },
      useSlottedLabel: true,
      useSlottedMessage: true,
      useSlottedDescription: true,
    });
    const status = await getLifecycleStatus(page);

    expect(status.componentDidLoad['p-input-date'], 'componentDidLoad: p-input-date').toBe(1);
    expect(status.componentDidLoad['p-icon'], 'componentDidLoad: p-icon').toBe(2);
    expect(status.componentDidLoad['p-button-pure'], 'componentDidLoad: p-button-pure').toBe(1);

    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(0);
    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(4);
  });

  test('should work without unnecessary round trips after state change', async ({ page }) => {
    await initInputDate(page, {
      props: { name: 'some-name', state: 'error' },
      useSlottedLabel: true,
      useSlottedMessage: true,
      useSlottedDescription: true,
    });
    const host = getHost(page);
    await setProperty(host, 'state', 'none');
    await waitForStencilLifecycle(page);
    const status = await getLifecycleStatus(page);

    expect(status.componentDidUpdate['p-input-date'], 'componentDidUpdate: input-date').toBe(1);

    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(4);
    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(1);
  });

  test('should work without unnecessary round trips after value change', async ({ page }) => {
    await initInputDate(page, { props: { name: 'some-name', state: 'error' } });
    const host = getHost(page);
    const status = await getLifecycleStatus(page);

    expect(status.componentDidLoad['p-input-date'], 'componentDidLoad: input-date').toBe(1);
    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(3);

    await setProperty(host, 'value', '2018-07-22');
    await waitForStencilLifecycle(page);
    const statusAfterChange = await getLifecycleStatus(page);

    expect(statusAfterChange.componentDidUpdate['p-input-date'], 'componentDidUpdate: input-date').toBe(1);
    expect(statusAfterChange.componentDidUpdate.all, 'componentDidUpdate: all').toBe(1);
  });
});

test.describe('Picker', () => {
  skipInBrowsers(['firefox', 'webkit'], () => {
    test.beforeEach(async ({ page }) => {
      await initInputDate(page, { props: { name: 'some-name' } });

      const inputDate = getInputDate(page);
      await inputDate.waitFor();

      await inputDate.evaluate((input: HTMLInputElement) => {
        (input as any).showPickerCalled = false;
        const original = input.showPicker;
        input.showPicker = function () {
          (input as any).showPickerCalled = true;
          if (original) original.call(input);
        };
      });
    });

    test('should call showPicker when calendar button is clicked', async ({ page }) => {
      const inputDate = getInputDate(page);
      const inputDateShowPickerButton = getInputDateShowPickerButton(page);

      await inputDateShowPickerButton.click();

      const called = await inputDate.evaluate((input: HTMLInputElement) => {
        return (input as any).showPickerCalled;
      });
      expect(called).toBe(true);
    });

    test('should call showPicker when calendar button is activated with keyboard', async ({ page }) => {
      const inputDate = getInputDate(page);
      const inputDateShowPickerButton = getInputDateShowPickerButton(page);
      await inputDate.click();

      await inputDate.press('Tab');
      await inputDate.press('Tab');
      await inputDate.press('Tab');
      await expect(inputDateShowPickerButton).toBeFocused();
      await page.keyboard.press('Enter');

      const called = await inputDate.evaluate((input: HTMLInputElement) => {
        return (input as any).showPickerCalled;
      });
      expect(called).toBe(true);
    });
  });
});
