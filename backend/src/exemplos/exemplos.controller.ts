import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Perfil } from '@prisma/client';
import { JwtAuthGuard, Perfis, PerfisGuard } from '../auth/auth.guards';
import { AtualizarExemploDto, CriarExemploDto } from './dto';
import { ExemplosService } from './exemplos.service';

@Controller('exemplos')
export class ExemplosController {
  constructor(private readonly exemplos: ExemplosService) {}

  @Get()
  listar() {
    return this.exemplos.listar();
  }

  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.exemplos.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  criar(@Body() dto: CriarExemploDto) {
    return this.exemplos.criar(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  atualizar(@Param('id') id: string, @Body() dto: AtualizarExemploDto) {
    return this.exemplos.atualizar(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  excluir(@Param('id') id: string) {
    return this.exemplos.excluir(id);
  }
}
