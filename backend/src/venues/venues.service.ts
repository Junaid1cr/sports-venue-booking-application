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

  /** Distinct sports and locations, for populating the filter dropdowns. */
  async filterOptions() {
    const venues = await this.prisma.venue.findMany({
      select: { sport: true, location: true },
    });
    const sports = [...new Set(venues.map((v) => v.sport))].sort();
    const locations = [...new Set(venues.map((v) => v.location))].sort();
    return { sports, locations };
  }

  async findOne(id: string) {
    const venue = await this.prisma.venue.findUnique({ where: { id } });
    if (!venue) {
      throw new NotFoundException('Venue not found');
    }
    return venue;
  }
}
