import { Module } from '@nestjs/common';
import { PesquisaController } from './pesquisa.controller';
import { PesquisaService } from './pesquisa.service';

@Module({
  controllers: [PesquisaController],
  providers: [PesquisaService],
})
export class PesquisaModule {}
