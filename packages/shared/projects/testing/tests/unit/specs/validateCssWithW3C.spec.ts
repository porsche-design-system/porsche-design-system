import { EventEmitter } from 'node:events';
import https from 'node:https';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateCssWithW3C, W3CUnavailableError } from '../../../src/validateCssWithW3C';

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

/** Fails the validator's request without the network, by the event of the request that reports it. */
const failWith = (event: 'timeout' | 'error', error?: Error): void => {
  vi.spyOn(https, 'request').mockImplementation((() => {
    const request = Object.assign(new EventEmitter(), {
      write: () => true,
      end: () => request.emit(event, error),
      destroy: () => {},
    });
    return request;
  }) as unknown as typeof https.request);
};

describe('validateCssWithW3C()', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [302, 'Found'],
    [429, 'Too Many Requests'],
    [500, 'Internal Server Error'],
    [522, '<none>'],
  ])('should reject with a W3CUnavailableError when the validator answers HTTP %i', async (status, statusMessage) => {
    respondWith(status, statusMessage);

    const error = await validateCssWithW3C('a { color: red }').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(W3CUnavailableError);
    expect((error as Error).message).toBe(`W3C CSS validator returned HTTP ${status} ${statusMessage}`);
  });

  it('should reject with a W3CUnavailableError when the validator does not answer in time', async () => {
    failWith('timeout');

    const error = await validateCssWithW3C('a { color: red }', { timeout: 5 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(W3CUnavailableError);
    expect((error as Error).message).toBe('W3C CSS validator took longer than 5ms');
  });

  it('should reject with a W3CUnavailableError when the validator cannot be reached', async () => {
    failWith('error', new Error('getaddrinfo ENOTFOUND jigsaw.w3.org'));

    const error = await validateCssWithW3C('a { color: red }').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(W3CUnavailableError);
    expect((error as Error).message).toBe(
      'W3C CSS validator could not be reached (getaddrinfo ENOTFOUND jigsaw.w3.org)'
    );
  });

  it('should reject with a plain Error for any other failing status, so the test still fails', async () => {
    respondWith(400, 'Bad Request');

    const error = await validateCssWithW3C('a { color: red }').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(W3CUnavailableError);
    expect((error as Error).message).toBe('W3C CSS validator returned HTTP 400 Bad Request');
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
