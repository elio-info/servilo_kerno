import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry, collectDefaultMetrics } from '@prometheus-io/client';

type Etiquetas = 'method' | 'route' | 'status';

/**
 * Registro de métricas para Prometheus. Los nombres y la etiqueta `status` son los que
 * esperan los dashboards de Grafana (monitoring/grafana/dashboards/cultura-backend.json).
 */
@Injectable()
export class MetricsService {
  readonly registry = new Registry();

  private readonly peticiones = new Counter<Etiquetas>({
    name: 'http_requests_total',
    help: 'Peticiones HTTP atendidas',
    labelNames: ['method', 'route', 'status'],
    registers: [this.registry],
  });

  private readonly duracion = new Histogram<Etiquetas>({
    name: 'http_request_duration_seconds',
    help: 'Duración de las peticiones HTTP en segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [this.registry],
  });

  constructor() {
    collectDefaultMetrics({ register: this.registry });
  }

  observar(method: string, route: string, status: number, segundos: number) {
    const etiquetas = { method, route, status: String(status) };
    this.peticiones.inc(etiquetas);
    this.duracion.observe(etiquetas, segundos);
  }

  metrics(): Promise<string> {
    return this.registry.metrics();
  }
}
