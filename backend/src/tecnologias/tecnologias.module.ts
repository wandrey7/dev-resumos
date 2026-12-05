import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TecnologiasController } from './tecnologias.controller';
import { TecnologiasService } from './tecnologias.service';

@Module({
  imports: [AuthModule],
  controllers: [TecnologiasController],
  providers: [TecnologiasService],
})
export class TecnologiasModule {}
