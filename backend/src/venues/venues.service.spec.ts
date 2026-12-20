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
    amenity: { findMany: jest.Mock };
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
      amenity: { findMany: jest.fn().mockResolvedValue([]) },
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
    prisma.venue.findMany.mockResolvedValue([{ id: 'v1', amenities: [] }]);
    prisma.venue.count.mockResolvedValue(25);

    const result = await service.findAll({ page: 3, limit: 10 });

    expect(prisma.venue.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
    expect(result).toEqual({
      items: [{ id: 'v1', amenities: [] }],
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
    prisma.venue.create.mockResolvedValue({ id: 'v1', amenities: [] });
    const data = {
      name: 'A',
      sport: 'B',
      city: 'C',
      location: 'D',
      pricePerSlot: 10,
      openTime: new Date('1970-01-01T06:00:00.000Z'),
      closeTime: new Date('1970-01-01T22:00:00.000Z'),
    };
    await service.create(data);
    expect(prisma.venue.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ name: 'A' }) }),
    );
  });

  it('links known amenities on create (connect by id)', async () => {
    prisma.amenity.findMany.mockResolvedValue([
      { id: 'amn_parking', name: 'Parking' },
    ]);
    prisma.venue.create.mockResolvedValue({ id: 'v1', amenities: [] });
    await service.create({
      name: 'A',
      sport: 'B',
      city: 'C',
      location: 'D',
      pricePerSlot: 10,
      openTime: new Date('1970-01-01T06:00:00.000Z'),
      closeTime: new Date('1970-01-01T22:00:00.000Z'),
      amenities: ['Parking'],
    });
    const arg = prisma.venue.create.mock.calls[0][0];
    expect(arg.data.amenities.create[0].amenity.connect).toEqual({
      id: 'amn_parking',
    });
  });

  it('rejects an amenity not in the catalog', async () => {
    prisma.amenity.findMany.mockResolvedValue([]); // nothing matches
    await expect(
      service.create({
        name: 'A',
        sport: 'B',
        city: 'C',
        location: 'D',
        pricePerSlot: 10,
        openTime: new Date('1970-01-01T06:00:00.000Z'),
        closeTime: new Date('1970-01-01T22:00:00.000Z'),
        amenities: ['Teleporter'],
      }),
    ).rejects.toMatchObject({ status: 400 });
    expect(prisma.venue.create).not.toHaveBeenCalled();
  });

  it('updates an existing venue', async () => {
    prisma.venue.findUnique.mockResolvedValue({ id: 'v1', amenities: [] });
    prisma.venue.update.mockResolvedValue({
      id: 'v1',
      pricePerSlot: 45,
      amenities: [],
    });
    await service.update('v1', { pricePerSlot: 45 });
    expect(prisma.venue.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'v1' },
        data: expect.objectContaining({ pricePerSlot: 45 }),
      }),
    );
  });

  it('refuses to update a missing venue', async () => {
    prisma.venue.findUnique.mockResolvedValue(null);
    await expect(service.update('x', {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.venue.update).not.toHaveBeenCalled();
  });

  it('removes a venue', async () => {
    prisma.venue.findUnique.mockResolvedValue({ id: 'v1', amenities: [] });
    prisma.venue.delete.mockResolvedValue({ id: 'v1' });
    await expect(service.remove('v1')).resolves.toEqual({ id: 'v1' });
  });
});
