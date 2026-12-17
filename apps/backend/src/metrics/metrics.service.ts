import { Injectable } from '@nestjs/common';
import {
  Counter,
  collectDefaultMetrics,
  Gauge,
  Histogram,
  Registry,
} from 'prom-client';

export type HttpMetricInput = {
  readonly durationMs: number;
  readonly method: string;
  readonly path: string;
  readonly status: number;
};

const DEFAULT_METRICS_PREFIX = 'cthutool_backend_';
const HTTP_DURATION_BUCKETS_SECONDS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30,
];
const SAFE_LABEL_VALUE_PATTERN = /^[a-zA-Z0-9_.:-]{1,80}$/;
const SENSITIVE_LABEL_KEY_PATTERN =
  /authorization|command.?id|cookie|html|local.?storage|password|profile.?path|query|raw.?url|request.?id|screenshot|secret|session.?storage|subject.?id|token|trace.?id|url/i;
const SENSITIVE_LABEL_VALUE_PATTERN =
  /[/?#&=]|https?:|token|secret|cookie|authorization|password/i;

@Injectable()
export class BackendMetricsService {
  private readonly registry = new Registry();
  private readonly httpRequestsTotal: Counter<string>;
  private readonly httpRequestDuration: Histogram<string>;
  private readonly readinessStatus: Gauge<string>;

  constructor() {
    this.registry.setDefaultLabels({ service: 'backend' });
    collectDefaultMetrics({
      prefix: DEFAULT_METRICS_PREFIX,
      register: this.registry,
    });

    this.httpRequestsTotal = new Counter({
      name: 'cthutool_backend_http_requests_total',
      help: 'Total backend HTTP requests.',
      labelNames: ['method', 'route', 'status_class', 'outcome'],
      registers: [this.registry],
    });
    this.httpRequestDuration = new Histogram({
      name: 'cthutool_backend_http_request_duration_seconds',
      help: 'Backend HTTP request duration in seconds.',
      labelNames: ['method', 'route', 'status_class', 'outcome'],
      buckets: HTTP_DURATION_BUCKETS_SECONDS,
      registers: [this.registry],
    });
    this.readinessStatus = new Gauge({
      name: 'cthutool_backend_readiness_status',
      help: 'Backend overall readiness status where 1 is the active status.',
      labelNames: ['status'],
      registers: [this.registry],
    });
  }

  contentType(): string {
    return this.registry.contentType;
  }

  async metrics(): Promise<string> {
    return this.registry.metrics();
  }

  recordHttpRequest(input: HttpMetricInput): void {
    this.guard(() => {
      const labels = assertSafeLabels({
        method: normalizeHttpMethod(input.method),
        outcome: normalizeHttpOutcome(input.status),
        route: normalizeHttpRoute(input.path),
        status_class: normalizeStatusClass(input.status),
      });
      this.httpRequestsTotal.inc(labels);
      this.httpRequestDuration.observe(
        labels,
        millisToSeconds(input.durationMs),
      );
    });
  }

  recordReadiness(): void {
    this.guard(() => {
      this.readinessStatus.set({ status: 'ready' }, 1);
    });
  }

  assertSafeLabelsForTest(
    labels: Record<string, string>,
  ): Record<string, string> {
    return assertSafeLabels(labels);
  }

  private guard(record: () => void): void {
    try {
      record();
    } catch {
      // Metrics collection must not change application behavior.
    }
  }
}

export function normalizeHttpRoute(path: string): string {
  const pathname = path.split('?')[0] || '/';
  if (pathname === '/metrics') {
    return 'metrics';
  }
  if (pathname === '/health' || pathname === '/health/') {
    return 'health';
  }
  if (pathname === '/health/ready' || pathname === '/health/ready/') {
    return 'health_ready';
  }
  const firstSegment = pathname.split('/').filter(Boolean)[0];
  if (!firstSegment) {
    return 'root';
  }
  return 'other';
}

function normalizeHttpMethod(method: string): string {
  const normalized = method.toUpperCase();
  return ['DELETE', 'GET', 'PATCH', 'POST', 'PUT'].includes(normalized)
    ? normalized
    : 'OTHER';
}

function normalizeHttpOutcome(status: number): string {
  if (status >= 500) {
    return 'error';
  }
  if (status >= 400) {
    return 'failure';
  }
  return 'success';
}

function normalizeStatusClass(status: number): string {
  if (status >= 100 && status < 600) {
    return `${Math.floor(status / 100)}xx`;
  }
  return 'unknown';
}

function assertSafeLabels<T extends Record<string, string>>(labels: T): T {
  for (const [key, value] of Object.entries(labels)) {
    if (SENSITIVE_LABEL_KEY_PATTERN.test(key)) {
      throw new Error(`unsafe metric label key: ${key}`);
    }
    if (
      !SAFE_LABEL_VALUE_PATTERN.test(value) ||
      SENSITIVE_LABEL_VALUE_PATTERN.test(value)
    ) {
      throw new Error(`unsafe metric label value for ${key}`);
    }
  }
  return labels;
}

function millisToSeconds(durationMs: number): number {
  return Math.max(0, durationMs) / 1000;
}
