import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (env: Record<string, unknown>) => {
        const required = ['DATABASE_URL', 'PORT', 'CORS_ORIGIN'];
        const missing = required.filter((key) => !env[key]);
        if (missing.length > 0) {
          throw new Error(
            `Variaveis de ambiente ausentes: ${missing.join(', ')}`,
          );
        }
        return env;
      },
    }),
    PrismaModule,
    HealthModule,
  ],
})
export class AppModule {}
