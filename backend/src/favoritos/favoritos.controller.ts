import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard, UsuarioPublico } from '../auth/auth.guards';
import { FavoritosService } from './favoritos.service';

interface RequisicaoAutenticada {
  usuario: UsuarioPublico;
}

@Controller('favoritos')
@UseGuards(JwtAuthGuard)
export class FavoritosController {
  constructor(private readonly favoritos: FavoritosService) {}

  @Get()
  listar(@Req() req: RequisicaoAutenticada) {
    return this.favoritos.listar(req.usuario.id);
  }

  @Post(':conteudoId')
  favoritar(
    @Param('conteudoId') conteudoId: string,
    @Req() req: RequisicaoAutenticada,
  ) {
    return this.favoritos.favoritar(req.usuario.id, conteudoId);
  }

  @Delete(':conteudoId')
  remover(
    @Param('conteudoId') conteudoId: string,
    @Req() req: RequisicaoAutenticada,
  ) {
    return this.favoritos.remover(req.usuario.id, conteudoId);
  }
}
