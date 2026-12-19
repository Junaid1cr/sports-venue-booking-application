import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';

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
    // Feature modules (venues, slots, bookings, admin) are added in later phases.
  ],
})
export class AppModule {}
