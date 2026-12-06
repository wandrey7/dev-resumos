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
import { CategoriasService } from './categorias.service';
import { AtualizarCategoriaDto, CriarCategoriaDto } from './dto';

@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categorias: CategoriasService) {}

  // Leitura pública: alimenta as telas /categorias e /categorias/:slug.
  @Get()
  listar() {
    return this.categorias.listar();
  }

  @Get('slug/:slug')
  buscarPorSlug(@Param('slug') slug: string) {
    return this.categorias.buscarPorSlug(slug);
  }

  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.categorias.buscarPorId(id);
  }

  // Escrita restrita a administradores (401 sem token, 403 sem perfil admin).
  @Post()
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  criar(@Body() dto: CriarCategoriaDto) {
    return this.categorias.criar(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  atualizar(@Param('id') id: string, @Body() dto: AtualizarCategoriaDto) {
    return this.categorias.atualizar(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis(Perfil.admin)
  excluir(@Param('id') id: string) {
    return this.categorias.excluir(id);
  }
}
