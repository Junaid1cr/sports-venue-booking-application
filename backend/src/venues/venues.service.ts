import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueryVenuesDto } from './dto/query-venues.dto';

@Injectable()
export class VenuesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryVenuesDto) {
    const where: Prisma.VenueWhereInput = {};
    if (query.q) where.name = { contains: query.q };
    if (query.sport) where.sport = query.sport;
    if (query.city) where.city = query.city;
    if (query.location) where.location = query.location;

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const [items, total] = await Promise.all([
      this.prisma.venue.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.venue.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async filterOptions() {
    const venues = await this.prisma.venue.findMany({
      select: { sport: true, city: true, location: true },
    });
    const sports = [...new Set(venues.map((v) => v.sport))].sort();
    const cities = [...new Set(venues.map((v) => v.city))].sort();
    const locations = [...new Set(venues.map((v) => v.location))].sort();
    return { sports, cities, locations };
  }

  async findOne(id: string) {
    const venue = await this.prisma.venue.findUnique({ where: { id } });
    if (!venue) {
      throw new NotFoundException('Venue not found');
    }
    return venue;
  }

  create(data: Prisma.VenueCreateInput) {
    return this.prisma.venue.create({ data });
  }

  async update(id: string, data: Prisma.VenueUpdateInput) {
    await this.findOne(id);
    return this.prisma.venue.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.venue.delete({ where: { id } });
    return { id };
  }
}
