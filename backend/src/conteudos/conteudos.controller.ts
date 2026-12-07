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
import { AtualizarConteudoDto, CriarConteudoDto } from './dto';
import { ConteudosService } from './conteudos.service';

@Controller('conteudos')
export class ConteudosController {
  constructor(private readonly conteudos: ConteudosService) {}

  @Get()
  listar() {
    return this.conteudos.listar();
  }

  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.conteudos.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  criar(@Body() dto: CriarConteudoDto) {
    return this.conteudos.criar(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  atualizar(@Param('id') id: string, @Body() dto: AtualizarConteudoDto) {
    return this.conteudos.atualizar(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  excluir(@Param('id') id: string) {
    return this.conteudos.excluir(id);
  }
}
