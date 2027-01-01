import { Module } from '@nestjs/common';
import { MetricsModule } from './metrics';
import { HealthModule } from './modules/health/health.module';
import { ObservabilityModule } from './observability';

@Module({
  imports: [MetricsModule, ObservabilityModule, HealthModule],
})
export class AppModule {}
