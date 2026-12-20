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

const IMG: Record<string, string> = {
  Football:
    'https://images.unsplash.com/photo-1459865264687-595d652de67e?auto=format&fit=crop&w=1200&q=70',
  Tennis:
    'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=70',
  Basketball:
    'https://images.unsplash.com/photo-1505666287802-931dc83948e9?auto=format&fit=crop&w=1200&q=70',
  Badminton:
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=70',
};

const VENUE_DATA: {
  name: string;
  sport: string;
  city: string;
  location: string;
  pricePerSlot: number;
  description: string;
}[] = [
  { name: 'Greenfield Arena', sport: 'Football', city: 'Mumbai', location: 'Andheri', pricePerSlot: 1200, description: 'Full-size 5-a-side turf pitch with floodlights.' },
  { name: 'CenterPoint Indoor', sport: 'Basketball', city: 'Mumbai', location: 'Bandra', pricePerSlot: 900, description: 'Indoor wooden court, air-conditioned, with scoreboard.' },
  { name: 'Shuttle Pro Arena', sport: 'Badminton', city: 'Mumbai', location: 'Powai', pricePerSlot: 500, description: 'Six pro courts with anti-slip flooring and pro lighting.' },
  { name: 'Riverside Courts', sport: 'Tennis', city: 'Bangalore', location: 'Koramangala', pricePerSlot: 700, description: 'Two hard courts with a shaded seating area.' },
  { name: 'Ace Tennis Club', sport: 'Tennis', city: 'Bangalore', location: 'Indiranagar', pricePerSlot: 800, description: 'Clay and hard courts with a members lounge.' },
  { name: 'Smash Badminton Hall', sport: 'Badminton', city: 'Delhi', location: 'Saket', pricePerSlot: 450, description: 'Four professional courts with anti-slip flooring.' },
  { name: 'Grand Slam Courts', sport: 'Tennis', city: 'Delhi', location: 'Dwarka', pricePerSlot: 950, description: 'Premium hard courts with floodlights and coaching.' },
  { name: 'Kickoff Turf', sport: 'Football', city: 'Chennai', location: 'Velachery', pricePerSlot: 1100, description: '7-a-side turf pitch, lights until late.' },
  { name: 'Downtown Hoops', sport: 'Basketball', city: 'Chennai', location: 'Anna Nagar', pricePerSlot: 800, description: 'Street-style indoor court with full scoreboard.' },
  { name: 'Marine Drive Futsal', sport: 'Football', city: 'Mumbai', location: 'Juhu', pricePerSlot: 1000, description: 'Seaside 5-a-side futsal turf with night lights.' },
  { name: 'Hoopster Court', sport: 'Basketball', city: 'Mumbai', location: 'Dadar', pricePerSlot: 850, description: 'Covered half-court with pro hoops and seating.' },
  { name: 'Smash Point', sport: 'Badminton', city: 'Mumbai', location: 'Malad', pricePerSlot: 550, description: 'Eight wooden courts with excellent ventilation.' },
  { name: 'Baseline Tennis', sport: 'Tennis', city: 'Mumbai', location: 'Thane', pricePerSlot: 650, description: 'Synthetic hard courts with coaching available.' },
  { name: 'Turf Nation', sport: 'Football', city: 'Bangalore', location: 'Whitefield', pricePerSlot: 1100, description: 'Premium 7-a-side turf with changing rooms.' },
  { name: 'Dunk House', sport: 'Basketball', city: 'Bangalore', location: 'HSR Layout', pricePerSlot: 900, description: 'Full indoor court with a glass backboard.' },
  { name: 'Feather Courts', sport: 'Badminton', city: 'Bangalore', location: 'Jayanagar', pricePerSlot: 480, description: 'Six synthetic courts, early-morning slots available.' },
  { name: 'Deuce Club', sport: 'Tennis', city: 'Bangalore', location: 'Marathahalli', pricePerSlot: 750, description: 'Two clay courts with a relaxed clubhouse.' },
  { name: 'Capital Turf', sport: 'Football', city: 'Delhi', location: 'Rohini', pricePerSlot: 1150, description: 'Large turf with two bookable halves.' },
  { name: 'Slam Dunk Arena', sport: 'Basketball', city: 'Delhi', location: 'Hauz Khas', pricePerSlot: 950, description: 'Indoor court with scoreboard and AC.' },
  { name: 'Rally Badminton', sport: 'Badminton', city: 'Delhi', location: 'Janakpuri', pricePerSlot: 500, description: 'Four pro courts with anti-slip mats.' },
  { name: 'Court Kings Tennis', sport: 'Tennis', city: 'Delhi', location: 'Vasant Kunj', pricePerSlot: 1000, description: 'Floodlit hard courts open until late.' },
  { name: 'Marina Turf', sport: 'Football', city: 'Chennai', location: 'Adyar', pricePerSlot: 1050, description: '5-a-side turf close to the beach.' },
  { name: 'Net Rush Badminton', sport: 'Badminton', city: 'Chennai', location: 'T. Nagar', pricePerSlot: 470, description: 'Central courts with easy parking.' },
  { name: 'Topspin Tennis', sport: 'Tennis', city: 'Chennai', location: 'OMR', pricePerSlot: 800, description: 'Modern hard courts on the IT corridor.' },
];

const AMENITIES: Record<string, string> = {
  Football: 'Floodlights,Parking,Changing Room,Drinking Water,First Aid',
  Basketball: 'Indoor,Air Conditioning,Parking,Drinking Water,Seating',
  Tennis: 'Floodlights,Parking,Changing Room,Drinking Water,Washroom',
  Badminton: 'Indoor,Air Conditioning,Parking,Drinking Water,Washroom',
};

const VENUES = VENUE_DATA.map((v, i) => ({
  ...v,
  imageUrl: IMG[v.sport],
  // Recurring daily hours, stored as MySQL TIME (1970 date part is ignored).
  openTime: new Date('1970-01-01T06:00:00.000Z'),
  closeTime: new Date('1970-01-01T22:00:00.000Z'),
  amenities: (AMENITIES[v.sport] ?? 'Parking,Drinking Water').split(','),
  rating: Math.round((4.1 + ((i * 7) % 8) / 10) * 10) / 10,
  ratingCount: 12 + ((i * 13) % 80),
}));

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

// Build the absolute instant for a calendar day (YYYY-MM-DD) + "HH:mm", read as
// IST (fixed UTC+5:30, no DST).
const IST_OFFSET_MINUTES = 330;
function istInstant(dateYmd: string, hhmm: string): Date {
  const [y, m, d] = dateYmd.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000);
}

async function main() {
  console.log('Seeding database…');

  // Reset venue content, but keep registered users (upsert the demo accounts).
  await prisma.booking.deleteMany();
  await prisma.slot.deleteMany();
  await prisma.venue.deleteMany();

  const admin = await prisma.user.upsert({
    where: { email: ADMIN.email },
    update: {
      name: ADMIN.name,
      passwordHash: await bcrypt.hash(ADMIN.password, SALT_ROUNDS),
      role: Role.ADMIN,
    },
    create: {
      name: ADMIN.name,
      email: ADMIN.email,
      passwordHash: await bcrypt.hash(ADMIN.password, SALT_ROUNDS),
      role: Role.ADMIN,
    },
  });
  const demoUser = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: {
      name: DEMO_USER.name,
      passwordHash: await bcrypt.hash(DEMO_USER.password, SALT_ROUNDS),
      role: Role.USER,
    },
    create: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash: await bcrypt.hash(DEMO_USER.password, SALT_ROUNDS),
      role: Role.USER,
    },
  });
  console.log(`  • admin: ${admin.email}`);
  console.log(`  • user:  ${demoUser.email}`);

  for (const v of VENUES) {
    const { amenities, ...venueData } = v;
    const venue = await prisma.venue.create({
      data: {
        ...venueData,
        amenities: {
          create: amenities.map((name) => ({
            amenity: {
              connectOrCreate: { where: { name }, create: { name } },
            },
          })),
        },
      },
    });

    const slots: {
      venueId: string;
      startTime: Date;
      endTime: Date;
      status: SlotStatus;
    }[] = [];

    const today = dateOnly(new Date());
    for (let day = 0; day < DAYS_AHEAD; day++) {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() + day);
      const ymd = date.toISOString().slice(0, 10);
      for (const [startTime, endTime] of TIME_SLOTS) {
        slots.push({
          venueId: venue.id,
          startTime: istInstant(ymd, startTime),
          endTime: istInstant(ymd, endTime),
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
