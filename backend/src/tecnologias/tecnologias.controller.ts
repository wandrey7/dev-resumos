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
import { AtualizarTecnologiaDto, CriarTecnologiaDto } from './dto';
import { TecnologiasService } from './tecnologias.service';

@Controller('tecnologias')
export class TecnologiasController {
  constructor(private readonly tecnologias: TecnologiasService) {}

  @Get()
  listar() {
    return this.tecnologias.listar();
  }

  @Get('populares')
  listarPopulares() {
    return this.tecnologias.listarPopulares();
  }

  @Get('recentes')
  listarRecentes() {
    return this.tecnologias.listarRecentes();
  }

  @Get('slug/:slug')
  buscarPorSlug(@Param('slug') slug: string) {
    return this.tecnologias.buscarPorSlug(slug);
  }

  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.tecnologias.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  criar(@Body() dto: CriarTecnologiaDto) {
    return this.tecnologias.criar(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  atualizar(@Param('id') id: string, @Body() dto: AtualizarTecnologiaDto) {
    return this.tecnologias.atualizar(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  excluir(@Param('id') id: string) {
    return this.tecnologias.excluir(id);
  }
}
