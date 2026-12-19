import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;
  const prismaMock = {
    $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }]),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prismaMock }],
    }).compile();

    controller = moduleRef.get(HealthController);
  });

  it('root() reports the service name and ok status', () => {
    expect(controller.root()).toEqual({
      name: 'sports-venue-booking-api',
      status: 'ok',
    });
  });

  it('health() reports db up when the query succeeds', async () => {
    const result = await controller.health();
    expect(result.status).toBe('ok');
    expect(result.db).toBe('up');
  });

  it('health() reports degraded when the db query fails', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(new Error('no db'));
    const result = await controller.health();
    expect(result.status).toBe('degraded');
    expect(result.db).toBe('down');
  });
});
