import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import { Anonymous } from '../authz/decorators/anonymous.decorator';
import { MetricsService } from './metrics.service';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  // Sin JWT: Prometheus no manda token. nginx lo bloquea desde internet; solo se lee dentro de la red de Docker.
  @Get()
  @Anonymous()
  async obtener(@Res() res: Response) {
    res.set('Content-Type', this.metrics.registry.contentType);
    res.send(await this.metrics.metrics());
  }
}
