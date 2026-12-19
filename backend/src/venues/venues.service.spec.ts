import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from './venues.service';

describe('VenuesService', () => {
  let service: VenuesService;
  let prisma: {
    venue: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      venue: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new VenuesService(prisma as unknown as PrismaService);
  });

  it('builds a where clause from the provided filters', async () => {
    await service.findAll({ q: 'arena', sport: 'Football', location: 'Downtown' });

    expect(prisma.venue.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          name: { contains: 'arena' },
          sport: 'Football',
          location: 'Downtown',
        },
        orderBy: { name: 'asc' },
      }),
    );
  });

  it('omits empty filters from the where clause', async () => {
    await service.findAll({});
    expect(prisma.venue.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {}, orderBy: { name: 'asc' } }),
    );
  });

  it('applies pagination with skip/take and returns metadata', async () => {
    prisma.venue.findMany.mockResolvedValue([{ id: 'v1' }]);
    prisma.venue.count.mockResolvedValue(25);

    const result = await service.findAll({ page: 3, limit: 10 });

    expect(prisma.venue.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
    expect(result).toEqual({
      items: [{ id: 'v1' }],
      total: 25,
      page: 3,
      limit: 10,
      totalPages: 3,
    });
  });

  it('defaults to page 1 and limit 12', async () => {
    await service.findAll({});
    expect(prisma.venue.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 12 }),
    );
  });

  it('returns distinct, sorted filter options', async () => {
    prisma.venue.findMany.mockResolvedValue([
      { sport: 'Tennis', city: 'Riverside', location: 'Eastside' },
      { sport: 'Football', city: 'Springfield', location: 'Downtown' },
      { sport: 'Tennis', city: 'Riverside', location: 'Eastside' },
    ]);
    const result = await service.filterOptions();
    expect(result).toEqual({
      sports: ['Football', 'Tennis'],
      cities: ['Riverside', 'Springfield'],
      locations: ['Downtown', 'Eastside'],
    });
  });

  it('throws NotFound when a venue does not exist', async () => {
    prisma.venue.findUnique.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('creates a venue', async () => {
    prisma.venue.create.mockResolvedValue({ id: 'v1' });
    const data = {
      name: 'A',
      sport: 'B',
      city: 'C',
      location: 'D',
      pricePerSlot: 10,
    };
    await service.create(data);
    expect(prisma.venue.create).toHaveBeenCalledWith({ data });
  });

  it('updates an existing venue', async () => {
    prisma.venue.findUnique.mockResolvedValue({ id: 'v1' });
    prisma.venue.update.mockResolvedValue({ id: 'v1', pricePerSlot: 45 });
    await service.update('v1', { pricePerSlot: 45 });
    expect(prisma.venue.update).toHaveBeenCalledWith({
      where: { id: 'v1' },
      data: { pricePerSlot: 45 },
    });
  });

  it('refuses to update a missing venue', async () => {
    prisma.venue.findUnique.mockResolvedValue(null);
    await expect(service.update('x', {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.venue.update).not.toHaveBeenCalled();
  });

  it('removes a venue', async () => {
    prisma.venue.findUnique.mockResolvedValue({ id: 'v1' });
    prisma.venue.delete.mockResolvedValue({ id: 'v1' });
    await expect(service.remove('v1')).resolves.toEqual({ id: 'v1' });
  });
});
