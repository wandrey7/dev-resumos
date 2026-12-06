import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CategoriasModule } from './categorias/categorias.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (env: Record<string, unknown>) => {
        const required = ['DATABASE_URL', 'PORT', 'CORS_ORIGIN', 'JWT_SECRET'];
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
    AuthModule,
    UsuariosModule,
    CategoriasModule,
  ],
})
export class AppModule {}
