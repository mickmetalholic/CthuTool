import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';

let online = false;
const api = createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (req.url === '/api/v1/home') {
    res.end(
      JSON.stringify([
        {
          name: 'Emby',
          group: 'Media',
          state: 'unchecked',
          href: 'https://example.invalid/',
        },
      ]),
    );
    return;
  }
  if (req.url === '/api/client-events') {
    res.writeHead(202).end('{"accepted":true}');
    return;
  }
  if (req.url === '/health') {
    res.end('{"status":"ok"}');
    return;
  }
  res.writeHead(online ? 200 : 503).end(
    JSON.stringify({
      status: online ? 'ready' : 'unavailable',
      checks: { database: { status: online ? 'ok' : 'unavailable' } },
    }),
  );
});
test.beforeAll(async () => {
  await new Promise<void>((resolve) => api.listen(34762, '127.0.0.1', resolve));
});
test.afterAll(() => {
  api.close();
});
test('SSR and retry without navigation', async ({ page, request, baseURL }) => {
  const errors: string[] = [];

  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const html = await (await request.get('/status')).text();
  expect(html).toContain('数据库不可用');
  expect(html).not.toContain('34762');
  const foreign = await request.post('/api/diagnostics', {
    headers: {
      origin: 'https://outside.invalid',
      'x-cthutool-event': 'refresh',
    },
  });
  expect(foreign.status()).toBe(403);
  const trusted = await request.post('/api/diagnostics', {
    headers: { origin: String(baseURL), 'x-cthutool-event': 'refresh' },
  });
  expect(trusted.status()).toBe(202);
  await page.goto('/status');
  await expect(page).toHaveURL('/?panel=status');
  await expect(page.getByRole('link', { name: /Emby/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '暂停自动刷新' }))
    .toBeEnabled({ timeout: 12000 })
    .catch((e) => {
      throw new Error(errors.join('\n') || e.message);
    });
  await page.getByRole('button', { name: '暂停自动刷新' }).click();
  await expect(page.getByText('已暂停')).toBeVisible();
  online = true;
  await page.getByRole('button', { name: '重试' }).click();
  await expect(page.getByRole('status')).toContainText('所有服务运行正常');
  await expect(page.getByText('已暂停')).toBeVisible();
  await page.getByText('API 服务', { exact: true }).click();
  await expect(page.getByText(/请求 ID/).first()).toBeVisible();
  await page.getByText('API 服务', { exact: true }).click();
  await page.screenshot({
    path: test.info().outputPath('desktop.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({
    path: test.info().outputPath('mobile.png'),
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.getByRole('button', { name: '收起', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('region', { name: '服务状态' })).toBeHidden();
  await page.getByRole('button', { name: '服务状态' }).click();
  await expect(page.getByText('已暂停')).toBeVisible();
  await expect(page.locator('.bars > span.failed')).toHaveCount(1);
  expect(errors).toEqual([]);
});
