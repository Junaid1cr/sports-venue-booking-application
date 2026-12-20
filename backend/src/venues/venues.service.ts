import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueryVenuesDto } from './dto/query-venues.dto';

const VENUE_INCLUDE = {
  amenities: { include: { amenity: true } },
} satisfies Prisma.VenueInclude;

type VenueWithAmenities = Prisma.VenueGetPayload<{ include: typeof VENUE_INCLUDE }>;

// Flatten the join rows into a plain string[] for the API.
function toApi(venue: VenueWithAmenities) {
  const { amenities, ...rest } = venue;
  return { ...rest, amenities: amenities.map((va) => va.amenity.name) };
}

type VenueBase = {
  name: string;
  sport: string;
  city: string;
  location: string;
  pricePerSlot: number;
  description?: string | null;
  imageUrl?: string | null;
  openTime: Date;
  closeTime: Date;
};
export type CreateVenueData = VenueBase & { amenities?: string[] };
export type UpdateVenueData = Partial<VenueBase> & { amenities?: string[] };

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
        include: VENUE_INCLUDE,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.venue.count({ where }),
    ]);

    return {
      items: items.map(toApi),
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
    const venue = await this.prisma.venue.findUnique({
      where: { id },
      include: VENUE_INCLUDE,
    });
    if (!venue) {
      throw new NotFoundException('Venue not found');
    }
    return toApi(venue);
  }

  // Resolve amenity names to connect-writes, rejecting any not in the catalog.
  private async amenityConnect(names: string[]) {
    const wanted = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
    if (wanted.length === 0) return undefined;
    const found = await this.prisma.amenity.findMany({
      where: { name: { in: wanted } },
      select: { id: true, name: true },
    });
    const known = new Set(found.map((a) => a.name));
    const unknown = wanted.filter((n) => !known.has(n));
    if (unknown.length) {
      throw new BadRequestException(`Unknown amenities: ${unknown.join(', ')}`);
    }
    return { create: found.map((a) => ({ amenity: { connect: { id: a.id } } })) };
  }

  async create(data: CreateVenueData) {
    const { amenities, ...rest } = data;
    const amenityWrite = amenities ? await this.amenityConnect(amenities) : undefined;
    const venue = await this.prisma.venue.create({
      data: { ...rest, ...(amenityWrite ? { amenities: amenityWrite } : {}) },
      include: VENUE_INCLUDE,
    });
    return toApi(venue);
  }

  async update(id: string, data: UpdateVenueData) {
    await this.findOne(id);
    const { amenities, ...rest } = data;
    const amenityWrite =
      amenities !== undefined ? await this.amenityConnect(amenities) : undefined;
    const venue = await this.prisma.venue.update({
      where: { id },
      data: {
        ...rest,
        // Replace the whole set when amenities are provided ([] clears them).
        ...(amenities !== undefined
          ? { amenities: { deleteMany: {}, ...(amenityWrite ?? {}) } }
          : {}),
      },
      include: VENUE_INCLUDE,
    });
    return toApi(venue);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.venue.delete({ where: { id } });
    return { id };
  }
}
