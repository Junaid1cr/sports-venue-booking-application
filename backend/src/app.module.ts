import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VenuesModule } from './venues/venues.module';
import { SlotsModule } from './slots/slots.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Local dev reads the single root .env; in prod the platform injects env vars.
      envFilePath: ['../.env', '.env'],
    }),
    PrismaModule,
    HealthModule,
    UsersModule,
    AuthModule,
    VenuesModule,
    SlotsModule,
    // Feature modules (bookings, admin) are added in later phases.
  ],
})
export class AppModule {}
