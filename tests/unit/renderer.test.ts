import { expect, test } from '@playwright/test';
import { isMinimalRendererPlaceholder, renderSlidesToPngBase64, type RendererDependencies } from '../../src/lib/renderer';

const draft = {
  slides: [{ slideNumber: 1, title: 'Renderização válida', body: 'O conteúdo precisa aparecer na imagem.' }],
};

function withRealRuntime<T>(callback: () => Promise<T>): Promise<T> {
  const env = process.env as Record<string, string | undefined>;
  const previous = {
    NODE_ENV: env.NODE_ENV,
    ZELO_TEST_MODE: env.ZELO_TEST_MODE,
    NEXT_PUBLIC_ZELO_TEST_MODE: env.NEXT_PUBLIC_ZELO_TEST_MODE,
    ZELO_TEST_NETWORK_GUARD: env.ZELO_TEST_NETWORK_GUARD,
  };
  env.NODE_ENV = 'development';
  env.ZELO_TEST_MODE = 'false';
  env.NEXT_PUBLIC_ZELO_TEST_MODE = 'false';
  env.ZELO_TEST_NETWORK_GUARD = '1';
  return callback().finally(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }
  });
}

test.describe('renderer result boundary', () => {
  test('isolated tests return an explicitly simulated image', async () => {
    const result = await renderSlidesToPngBase64(draft, 'Zelo Test');
    expect(result.status).toBe('simulated');
    if (result.status === 'simulated') expect(isMinimalRendererPlaceholder(result.slides[0])).toBe(true);
  });

  test('browser launch failure is returned as failure, never a placeholder image', async () => {
    const dependencies: RendererDependencies = {
      launch: async () => { throw new Error('browser launch timeout'); },
    };
    const result = await withRealRuntime(() => renderSlidesToPngBase64(draft, 'Zelo Test', dependencies));
    expect(result).toMatchObject({ status: 'failed', error: 'browser launch timeout' });
  });

  test('page rendering failure is returned as failure and closes the browser', async () => {
    let closed = false;
    const dependencies: RendererDependencies = {
      launch: async () => ({
        newContext: async () => ({
          newPage: async () => ({
            setContent: async () => { throw new Error('page rendering timeout'); },
            evaluate: async <T>() => undefined as T,
            screenshot: async () => Buffer.from(''),
          }),
          close: async () => undefined,
        }),
        close: async () => { closed = true; },
      }),
    };
    const result = await withRealRuntime(() => renderSlidesToPngBase64(draft, 'Zelo Test', dependencies));
    expect(result).toMatchObject({ status: 'failed', error: 'page rendering timeout' });
    expect(closed).toBe(true);
  });

  test('a completed page render is reported as rendered output', async () => {
    const dependencies: RendererDependencies = {
      launch: async () => ({
        newContext: async () => ({
          newPage: async () => ({
            setContent: async () => undefined,
            evaluate: async <T>() => undefined as T,
            screenshot: async () => Buffer.from('rendered-content'),
          }),
          close: async () => undefined,
        }),
        close: async () => undefined,
      }),
    };
    const result = await withRealRuntime(() => renderSlidesToPngBase64(draft, 'Zelo Test', dependencies));
    expect(result).toEqual({ status: 'rendered', slides: [Buffer.from('rendered-content').toString('base64')] });
  });

  test('serverless ImageResponse default renderer produces valid PNG output without Playwright Chromium', async () => {
    const result = await withRealRuntime(() => renderSlidesToPngBase64(draft, 'Zelo Test'));
    expect(result.status).toBe('rendered');
    if (result.status === 'rendered') {
      expect(result.slides.length).toBe(1);
      expect(result.slides[0].startsWith('iVBORw0KGgo')).toBe(true);
    }
  });
});
