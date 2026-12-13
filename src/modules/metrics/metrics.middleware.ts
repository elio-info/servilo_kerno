import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { MetricsService } from './metrics.service';

/**
 * Cuenta cada petición al terminar la respuesta. Va como middleware (y no como interceptor)
 * para contar también las que rechaza un guard (401/403) o un filtro de excepciones.
 */
@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly metrics: MetricsService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const inicio = process.hrtime.bigint();
    res.on('finish', () => {
      // La ruta con parámetros (/cult/talentos/:id) evita una etiqueta por cada id.
      // Las que no coinciden con ninguna ruta (escáneres) se agrupan en una sola.
      const ruta = req.route?.path ?? 'sin_ruta';
      if (ruta === '/cult/metrics') return;
      const segundos = Number(process.hrtime.bigint() - inicio) / 1e9;
      this.metrics.observar(req.method, ruta, res.statusCode, segundos);
    });
    next();
  }
}
