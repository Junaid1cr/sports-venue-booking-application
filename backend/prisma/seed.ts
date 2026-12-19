/**
 * Database seed.
 *
 * - A promoted ADMIN account (from SEED_ADMIN_* env vars) so the admin UI is
 *   testable out of the box. Normal registration only ever creates a USER.
 * - A demo regular USER for quick logins.
 * - Venues + available slots so the discovery UI has data to show.
 */
import { PrismaClient, Role, SlotStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SALT_ROUNDS = 10;

const ADMIN = {
  name: process.env.SEED_ADMIN_NAME ?? 'Site Admin',
  email: process.env.SEED_ADMIN_EMAIL ?? 'admin@svb.test',
  password: process.env.SEED_ADMIN_PASSWORD ?? 'admin1234',
};

const DEMO_USER = {
  name: 'Demo User',
  email: 'user@svb.test',
  password: 'user1234',
};

const VENUES = [
  {
    name: 'Greenfield Arena',
    sport: 'Football',
    location: 'Downtown, Springfield',
    pricePerSlot: 40,
    description: 'Full-size 5-a-side turf pitch with floodlights.',
    imageUrl:
      'https://images.unsplash.com/photo-1459865264687-595d652de67e?auto=format&fit=crop&w=1200&q=70',
  },
  {
    name: 'Riverside Courts',
    sport: 'Tennis',
    location: 'Riverside Park',
    pricePerSlot: 25,
    description: 'Two hard courts next to the river, bookable per hour.',
    imageUrl:
      'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=70',
  },
  {
    name: 'CenterPoint Indoor',
    sport: 'Basketball',
    location: 'City Center',
    pricePerSlot: 35,
    description: 'Indoor wooden court, air-conditioned, with scoreboard.',
    imageUrl:
      'https://images.unsplash.com/photo-1505666287802-931dc83948e9?auto=format&fit=crop&w=1200&q=70',
  },
  {
    name: 'Smash Badminton Hall',
    sport: 'Badminton',
    location: 'Northside',
    pricePerSlot: 18,
    description: 'Four professional courts with anti-slip flooring.',
    imageUrl:
      'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=70',
  },
];

// Daily time slots to generate for each venue.
const TIME_SLOTS = [
  ['08:00', '09:00'],
  ['09:00', '10:00'],
  ['10:00', '11:00'],
  ['17:00', '18:00'],
  ['18:00', '19:00'],
  ['19:00', '20:00'],
];

const DAYS_AHEAD = 7;

function dateOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

async function main() {
  console.log('Seeding database…');

  // Clean slate (safe for a dev seed).
  await prisma.booking.deleteMany();
  await prisma.slot.deleteMany();
  await prisma.venue.deleteMany();
  await prisma.user.deleteMany();

  // Users — upsert so re-seeding keeps stable accounts.
  const admin = await prisma.user.create({
    data: {
      name: ADMIN.name,
      email: ADMIN.email,
      passwordHash: await bcrypt.hash(ADMIN.password, SALT_ROUNDS),
      role: Role.ADMIN,
    },
  });
  const demoUser = await prisma.user.create({
    data: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash: await bcrypt.hash(DEMO_USER.password, SALT_ROUNDS),
      role: Role.USER,
    },
  });
  console.log(`  • admin: ${admin.email}`);
  console.log(`  • user:  ${demoUser.email}`);

  for (const v of VENUES) {
    const venue = await prisma.venue.create({ data: v });

    const slots: {
      venueId: string;
      date: Date;
      startTime: string;
      endTime: string;
      status: SlotStatus;
    }[] = [];

    const today = dateOnly(new Date());
    for (let day = 0; day < DAYS_AHEAD; day++) {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() + day);
      for (const [startTime, endTime] of TIME_SLOTS) {
        slots.push({
          venueId: venue.id,
          date,
          startTime,
          endTime,
          status: SlotStatus.AVAILABLE,
        });
      }
    }

    await prisma.slot.createMany({ data: slots });
    console.log(`  • ${venue.name}: ${slots.length} slots`);
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
