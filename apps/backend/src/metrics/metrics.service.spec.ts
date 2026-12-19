import { BackendMetricsService, normalizeHttpRoute } from './metrics.service';

describe('BackendMetricsService', () => {
  it('renders Prometheus text exposition with backend metric families', async () => {
    const service = new BackendMetricsService();

    service.recordHttpRequest({
      durationMs: 25,
      method: 'GET',
      path: '/health/ready?token=secret',
      status: 200,
    });
    service.recordReadiness();

    const output = await service.metrics();

    expect(output).toContain('# HELP cthutool_backend_http_requests_total');
    expect(output).toMatch(
      metricLine('cthutool_backend_http_requests_total', {
        method: 'GET',
        outcome: 'success',
        route: 'health_ready',
        status_class: '2xx',
      }),
    );
    expect(output).toMatch(
      metricLine('cthutool_backend_readiness_status', { status: 'ready' }),
    );
    expect(output).not.toContain('token=secret');
  });

  it('normalizes high-cardinality labels to bounded values', () => {
    expect(normalizeHttpRoute('/unknown/123?token=secret')).toBe('other');
    expect(normalizeHttpRoute('/health?token=secret')).toBe('health');
  });

  it('rejects unsafe label keys and values in helper assertions', () => {
    const service = new BackendMetricsService();

    expect(() =>
      service.assertSafeLabelsForTest({ requestId: 'req-1' }),
    ).toThrow(/unsafe metric label key/);
    expect(() =>
      service.assertSafeLabelsForTest({ route: '/raw/path?x=1' }),
    ).toThrow(/unsafe metric label value/);
  });
});

function metricLine(
  name: string,
  labels: Record<string, string>,
  value = '1',
): RegExp {
  const lookaheads = Object.entries(labels)
    .map(([key, item]) => `(?=[^}]*${key}="${escapeRegExp(item)}")`)
    .join('');
  return new RegExp(`${name}\\{${lookaheads}[^}]*\\} ${value}`);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
