import 'reflect-metadata';
import { Controller, Get, INestApplication, Param } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { MetricsController } from './metrics.controller';
import { MetricsModule } from './metrics.module';

// Rutas de prueba que hacen de "backend" para contar peticiones.
@Controller('probe')
class ProbeController {
  @Get('ok/:id')
  ok(@Param('id') id: string) {
    return { id };
  }
}

describe('Métricas para Prometheus', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [MetricsModule],
      controllers: [ProbeController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('/cult');
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /cult/metrics es público: Prometheus no manda token', () => {
    expect(Reflect.getMetadata('anonymous', MetricsController.prototype.obtener)).toBe(true);
  });

  it('cuenta las peticiones con la ruta con parámetros y la etiqueta status que usan los dashboards', async () => {
    await request(app.getHttpServer()).get('/cult/probe/ok/1').expect(200);
    await request(app.getHttpServer()).get('/cult/probe/ok/2').expect(200);

    const res = await request(app.getHttpServer()).get('/cult/metrics').expect(200);

    expect(res.headers['content-type']).toMatch(/text\/plain/);
    // Dos ids distintos, una sola serie: no hay una etiqueta por cada id.
    expect(res.text).toContain(
      'http_requests_total{method="GET",route="/cult/probe/ok/:id",status="200"} 2',
    );
    expect(res.text).toContain('http_request_duration_seconds_bucket{');
  });

  it('agrupa las rutas inexistentes (escáneres) en una sola serie y cuenta los errores', async () => {
    await request(app.getHttpServer()).get('/cult/.env').expect(404);
    await request(app.getHttpServer()).get('/cult/wp-admin').expect(404);

    const res = await request(app.getHttpServer()).get('/cult/metrics').expect(200);

    expect(res.text).toContain('http_requests_total{method="GET",route="sin_ruta",status="404"} 2');
  });

  it('no se cuenta a sí mismo y expone las métricas de Node que usa el dashboard', async () => {
    const res = await request(app.getHttpServer()).get('/cult/metrics').expect(200);

    expect(res.text).not.toContain('route="/cult/metrics"');
    expect(res.text).toContain('nodejs_heap_size_used_bytes');
    expect(res.text).toContain('process_cpu_seconds_total');
  });
});
