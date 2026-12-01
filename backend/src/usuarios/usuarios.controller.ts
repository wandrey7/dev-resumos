import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Perfil } from '@prisma/client';
import {
  JwtAuthGuard,
  Perfis,
  PerfisGuard,
  UsuarioPublico,
} from '../auth/auth.guards';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './dto';
import { UsuariosService } from './usuarios.service';

interface RequisicaoAutenticada {
  usuario: UsuarioPublico;
}

@Controller('usuarios')
@UseGuards(JwtAuthGuard, PerfisGuard)
@Perfis(Perfil.admin)
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  listar() {
    return this.usuarios.listar();
  }

  @Post()
  criar(@Body() dto: CriarUsuarioDto) {
    return this.usuarios.criar(dto);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body() dto: AtualizarUsuarioDto) {
    return this.usuarios.atualizar(id, dto);
  }

  @Delete(':id')
  excluir(@Param('id') id: string, @Req() req: RequisicaoAutenticada) {
    return this.usuarios.excluir(id, req.usuario.id);
  }
}
