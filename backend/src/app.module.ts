import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Local dev reads the single root .env; in prod the platform injects env vars.
      envFilePath: ['../.env', '.env'],
    }),
    PrismaModule,
    HealthModule,
    // Feature modules (auth, venues, slots, bookings, admin) are added in later phases.
  ],
})
export class AppModule {}
