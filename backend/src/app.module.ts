import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ConteudosModule } from './conteudos/conteudos.module';
import { ExemplosModule } from './exemplos/exemplos.module';
import { FavoritosModule } from './favoritos/favoritos.module';
import { HealthModule } from './health/health.module';
import { PesquisaModule } from './pesquisa/pesquisa.module';
import { PrismaModule } from './prisma/prisma.module';
import { TecnologiasModule } from './tecnologias/tecnologias.module';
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
    TecnologiasModule,
    ConteudosModule,
    ExemplosModule,
    FavoritosModule,
    PesquisaModule,
  ],
})
export class AppModule {}
