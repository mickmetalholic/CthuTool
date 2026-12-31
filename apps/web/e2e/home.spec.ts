import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';
import { placeholders } from '../src/lib/catalog';

let offline = false;
const api = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  res.setHeader('Content-Type', 'application/json');
  if (offline) {
    res.writeHead(503).end('{}');
    return;
  }
  if (url.pathname === '/health' || url.pathname === '/health/ready') {
    res.end(
      JSON.stringify({
        status: url.pathname === '/health' ? 'ok' : 'ready',
        checks: { database: { status: 'ok' } },
      }),
    );
    return;
  }
  if (url.pathname === '/api/v1/home') {
    res.end(
      JSON.stringify(
        placeholders.map((s, i) => ({
          ...s,
          href: 'https://service.invalid/' + i,
          state:
            s.group === 'AI'
              ? 'unchecked'
              : i === 25
                ? 'unreachable'
                : 'reachable',
          latencyMs: 10 + i,
        })),
      ),
    );
    return;
  }
  const host = url.searchParams.get('host') || 'CTHULHU';
  const history = Array.from({ length: 180 }, (_, i) => ({
    time: Math.floor(Date.now() / 1000) - (179 - i) * 5,
    cpu: 15 + (i % 8) + (i % 39 === 0 ? 50 : 0),
    memoryTotal: 32 * 1024 ** 3,
    memoryUsed: (15 + Math.sin(i / 8)) * 1024 ** 3,
    diskTotal: 512 * 1024 ** 3,
    diskUsed: 228 * 1024 ** 3,
    read: 1e6 * (i % 9),
    write: 1e5 * (i % 18),
    rx: 3e6 * (1 + Math.sin(i / 4)),
    tx: 1e6 * (1 + Math.cos(i / 2)),
  }));
  res.end(
    JSON.stringify({
      hosts: ['CTHULHU', 'KAELTHAS'],
      host,
      history,
      current:
        host === 'CTHULHU'
          ? history.at(-1)
          : { time: history[179].time, cpu: 94 },
      cores: [28, 34, 16, 23, 19, 35, 18, 42],
      pods: [
        {
          name: 'media',
          namespace: 'default',
          milliCores: 820,
          memoryBytes: 1500000,
          history: history.map((p) => ({
            time: p.time,
            milliCores: p.cpu * 10,
            memoryBytes: p.memoryUsed,
          })),
        },
        {
          name: 'books',
          namespace: 'library',
          milliCores: 200,
          memoryBytes: 32000000,
        },
      ],
    }),
  );
});
test.beforeAll(
  () => new Promise<void>((resolve) => api.listen(34762, '127.0.0.1', resolve)),
);
test.afterAll(() => {
  api.close();
});
test('service directory, search, monitoring and small screens', async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  expect(await (await request.get('/')).text()).toContain(
    'Logseq Tech Learning',
  );
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto('/');
  await expect(page.getByTitle('展开资源监控')).toContainText('CTHULHU');
  await expect(page.locator('.service-row')).toHaveCount(26);
  await expect(page.getByText('不可达')).toHaveCount(1);
  await page.screenshot({
    path: test.info().outputPath('home.png'),
    fullPage: true,
  });
  await page.keyboard.press('/');
  const input = page.getByRole('textbox');
  await input.fill('hermes');
  await expect(page.getByText('4 个结果')).toBeVisible();
  await input.fill('hermes windows');
  await expect(page.getByText('2 个结果')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTitle('展开资源监控').click();
  await expect(page.getByText('Pod 资源排行')).toBeVisible();
  await expect(page.getByLabel('Pod 历史')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('monitor.png') });
  await page.getByRole('button', { name: '内存', exact: true }).click();
  await expect(page.locator('tbody tr').first()).toContainText('books');
  await page.getByRole('button', { name: '1 小时' }).click();
  await expect(page.getByRole('button', { name: '暂停刷新' })).toBeEnabled();
  await page.getByRole('button', { name: '暂停刷新' }).click();
  await expect(page.getByText('已暂停')).toBeVisible();
  await page.getByLabel('主机').selectOption('KAELTHAS');
  await expect(page.getByRole('alert')).toContainText('94%');
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(375);
  await page.getByLabel('主机').selectOption('CTHULHU');
  await expect(page.getByText('Pod 资源排行')).toBeVisible();
  await page.getByRole('button', { name: '收起', exact: true }).click();
  await expect(page.getByTitle('展开资源监控')).toContainText('CPU 18%');
  await page.screenshot({ path: test.info().outputPath('home-mobile.png') });
  await page.getByRole('button', { name: '搜索', exact: true }).click();
  await input.fill('Hermes');
  await page.screenshot({ path: test.info().outputPath('search.png') });
  await page.getByRole('button', { name: '取消' }).click();
  await page.getByLabel('切换浅色模式').click();
  await page.reload();
  await expect(page.getByLabel('切换深色模式')).toBeVisible();
  const directory = await page.locator('.directory').elementHandle();
  await page.getByRole('button', { name: '服务状态' }).click();
  await expect(page.getByRole('region', { name: '服务状态' })).toBeVisible();
  await expect(
    page.getByText('所有服务运行正常', { exact: true }).first(),
  ).toBeVisible();
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.screenshot({
    path: test.info().outputPath('integrated.png'),
    fullPage: true,
  });
  await page.getByTitle('展开资源监控').click();
  await expect(page.getByRole('region', { name: '服务状态' })).toBeHidden();
  await expect(page.getByRole('region', { name: '资源监控' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/');
  expect(await directory?.evaluate((el) => el.isConnected)).toBe(true);
  await page.goto('/monitor');
  await expect(page).toHaveURL('/?panel=monitor');
  await expect(page.locator('.service-row')).toHaveCount(26);
  await expect(
    page.getByText('处理器', { exact: false }).first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test('API outage never fabricates working links and retry recovers', async ({
  page,
}) => {
  offline = true;
  await page.goto('/');
  await expect(
    page.getByText('服务目录暂不可用', { exact: false }),
  ).toBeVisible();
  await expect(page.locator('.service-row[href]')).toHaveCount(0);
  offline = false;
  await page.getByText('重新加载').click();
  await expect(page.locator('.service-row[href]')).toHaveCount(26);
});
