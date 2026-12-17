import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok status payload with ISO timestamp', () => {
    const service = new HealthService();

    const result = service.getStatus();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('backend');
    expect(typeof result.timestamp).toBe('string');
    expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('reports readiness for the running backend', () => {
    const observability = { record: vi.fn() };
    const metrics = { recordReadiness: vi.fn() };
    const service = new HealthService(observability as never, metrics as never);

    expect(service.getReadiness()).toMatchObject({
      status: 'ready',
      service: 'backend',
      checks: {},
    });
    expect(observability.record).toHaveBeenCalledWith({
      event: 'health.readiness_ready',
      details: { status: 'ready' },
    });
    expect(metrics.recordReadiness).toHaveBeenCalledOnce();
  });
});
