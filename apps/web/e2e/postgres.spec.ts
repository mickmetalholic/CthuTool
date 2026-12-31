import { createConnection, createServer, type Socket } from 'node:net';
import { expect, test } from '@playwright/test';

// Interrupt only the test API's database connection. Leave PostgreSQL running.
test('PostgreSQL disconnect and recovery through the live Go API', async ({
  page,
  request,
}) => {
  const db = new URL(process.env.TEST_DATABASE_URL as string);
  let online = true;
  const sockets = new Set<Socket>();
  const proxy = createServer((client) => {
    if (!online) {
      client.destroy();
      return;
    }
    const upstream = createConnection(Number(db.port || 5432), db.hostname);
    for (const socket of [client, upstream]) {
      sockets.add(socket);
      socket.on('error', () => socket.destroy());
      socket.on('close', () => {
        sockets.delete(socket);
        client.destroy();
        upstream.destroy();
      });
    }
    client.pipe(upstream).pipe(client);
  });
  await new Promise<void>((resolve) =>
    proxy.listen(34763, '127.0.0.1', resolve),
  );
  const api = 'http://127.0.0.1:34762';
  try {
    await page.goto('/?panel=status');
    const banner = page
      .getByRole('region', { name: '服务状态' })
      .getByRole('status');
    await expect(banner).toContainText('所有服务运行正常');
    await page.screenshot({
      path: test.info().outputPath('healthy.png'),
      fullPage: true,
    });
    online = false;
    for (const socket of sockets) socket.destroy();
    expect((await request.get(api + '/health')).status()).toBe(200);
    expect((await request.get(api + '/health/ready')).status()).toBe(503);
    await page.getByRole('button', { name: '刷新', exact: true }).click();
    await expect(banner).toContainText('数据库不可用');
    online = true;
    await page.getByRole('button', { name: '重试' }).click();
    await expect(banner).toContainText('所有服务运行正常');
    await expect(page.locator('.bars > span.ok')).toHaveCount(2);
    await expect(page.locator('.bars > span.failed')).toHaveCount(1);
  } finally {
    proxy.close();
    for (const socket of sockets) socket.destroy();
  }
});
