import { Injectable, Optional } from '@nestjs/common';
// biome-ignore lint/style/useImportType: constructor injection token
import { BackendMetricsService } from '../../metrics';
// biome-ignore lint/style/useImportType: constructor injection token
import { BackendObservabilityService } from '../../observability';

@Injectable()
export class HealthService {
  constructor(
    @Optional()
    private readonly observability?: BackendObservabilityService,
    @Optional()
    private readonly metrics?: BackendMetricsService,
  ) {}

  getStatus() {
    return {
      status: 'ok' as const,
      service: 'backend',
      timestamp: new Date().toISOString(),
    };
  }

  getReadiness() {
    this.observability?.record({
      event: 'health.readiness_ready',
      details: { status: 'ready' },
    });
    this.metrics?.recordReadiness();
    return {
      ...this.getStatus(),
      status: 'ready' as const,
      checks: {},
    };
  }
}
