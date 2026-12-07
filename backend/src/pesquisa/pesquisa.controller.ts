import { Controller, Get, Query } from '@nestjs/common';
import { PesquisaQueryDto } from './dto';
import { PesquisaService } from './pesquisa.service';

@Controller('pesquisa')
export class PesquisaController {
  constructor(private readonly pesquisa: PesquisaService) {}

  @Get()
  buscar(@Query() query: PesquisaQueryDto) {
    return this.pesquisa.buscar(query.q);
  }
}
