import 'reflect-metadata';
import { AppController } from './app.controller';

describe('AppController.getHell (usado por el healthcheck de Docker)', () => {
  it('es un endpoint público: el healthcheck no lleva token y espera un 200, no un 401', () => {
    expect(Reflect.getMetadata('anonymous', AppController.prototype.getHell)).toBe(true);
  });
});
