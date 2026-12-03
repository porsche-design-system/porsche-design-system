import { EventEmitter } from 'node:events';
import https from 'node:https';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateCssWithW3C, W3CRateLimitError } from '../../../src/validateCssWithW3C';

/** Answers the validator's request without the network: a status, and a body for the statuses that have one. */
const respondWith = (statusCode: number, statusMessage: string, body = ''): void => {
  vi.spyOn(https, 'request').mockImplementation(((_url: unknown, _options: unknown, onResponse: unknown) => {
    const request = Object.assign(new EventEmitter(), {
      write: () => true,
      end: () => {
        const response = Object.assign(new EventEmitter(), { statusCode, statusMessage, resume: () => {} });
        (onResponse as (res: unknown) => void)(response);
        response.emit('data', body);
        response.emit('end');
      },
      destroy: () => {},
    });
    return request;
  }) as unknown as typeof https.request);
};

describe('validateCssWithW3C()', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should reject with a W3CRateLimitError when the validator answers HTTP 429', async () => {
    respondWith(429, 'Too Many Requests');

    const error = await validateCssWithW3C('a { color: red }').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(W3CRateLimitError);
    expect((error as Error).message).toBe('W3C CSS validator returned HTTP 429 Too Many Requests');
  });

  it('should reject with a plain Error for any other failing status, so the test still fails', async () => {
    respondWith(500, 'Internal Server Error');

    const error = await validateCssWithW3C('a { color: red }').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(W3CRateLimitError);
    expect((error as Error).message).toBe('W3C CSS validator returned HTTP 500 Internal Server Error');
  });

  it('should resolve with the errors the validator reports', async () => {
    respondWith(
      200,
      'OK',
      JSON.stringify({ cssvalidation: { validity: false, errors: [{ line: 1, message: ' Parse Error ' }] } })
    );

    await expect(validateCssWithW3C('a { color: }')).resolves.toEqual({
      valid: false,
      errors: [{ line: 1, context: undefined, message: 'Parse Error', type: undefined }],
      warnings: [],
    });
  });
});
