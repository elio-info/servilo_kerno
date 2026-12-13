import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Control_ActividadCultural_Service } from './control_actcult.service';
import { Control_ActividadCultural_Model } from '../schemas/control_actcult.schema';

describe('Control_ActividadCultural_Service.update', () => {
  const id = '69c69e06bbdbc87cd83cd6f9';
  const findByIdAndUpdate = jest.fn();
  let service: Control_ActividadCultural_Service;

  beforeEach(async () => {
    findByIdAndUpdate.mockReset().mockResolvedValue({ _id: id, name: 'Actividad', toObject() { return this; } });
    const moduleRef = await Test.createTestingModule({
      providers: [
        Control_ActividadCultural_Service,
        { provide: getModelToken(Control_ActividadCultural_Model.name), useValue: { findByIdAndUpdate } },
        { provide: getConnectionToken(), useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(Control_ActividadCultural_Service);
    jest.spyOn(service, 'findOne').mockResolvedValue({} as never);
  });

  it('actualiza por id: findByIdAndUpdate recibe (id, cambios, opciones), no el DTO como id', async () => {
    const dto = { id, estado_actividad: 'R' } as never;
    const traza = { trazaDTO: {}, save: jest.fn() } as never;

    await service.update(dto, traza);

    expect(findByIdAndUpdate).toHaveBeenCalledTimes(1);
    const [primero, segundo, tercero] = findByIdAndUpdate.mock.calls[0];
    expect(primero).toBe(id);
    expect(segundo).toMatchObject({ estado_actividad: 'R' });
    expect(tercero).toMatchObject({ new: true });
  });
});
