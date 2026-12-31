import { createApiClient } from '@cthutool/api-client';
import { expect, test } from '@playwright/test';

test('Go collector through the generated client and the production BFF', async ({
  page,
}) => {
  const api = createApiClient('http://127.0.0.1:34762');
  const result = await api.GET('/api/v1/home', {
    headers: { 'X-Request-ID': 'live-test' },
  });
  expect(result.response.headers.get('X-Request-ID')).toBe('live-test');
  expect(result.data?.[0]?.name).toBe('Local health');
  expect(
    (
      await api.GET('/api/v1/monitor', {
        params: { query: { host: 'unknown' } },
      })
    ).response.status,
  ).toBe(400);
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: /Local health/ }),
  ).toHaveAttribute('href', 'http://127.0.0.1:34761/status');
  await expect(page.locator('.latency')).toHaveAttribute(
    'data-state',
    'reachable',
  );
  await expect(page.getByTitle('展开资源监控')).toContainText(
    /LOCAL.*CPU \d+%.*内存 \d+%/,
    { timeout: 16000 },
  );
  await page.getByTitle('展开资源监控').click();
  await expect(page.getByLabel('处理器历史')).toBeVisible();
  const report = await api.GET('/api/v1/monitor', {
    params: { query: { host: 'LOCAL', minutes: 5 } },
  });
  expect(report.data?.cores.length).toBeGreaterThan(0);
  expect(report.data?.history.length).toBeGreaterThanOrEqual(2);
  await page.screenshot({ path: test.info().outputPath('live.png') });
});
