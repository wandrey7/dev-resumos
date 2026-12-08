import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { UsuarioPublico, JwtAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { NOME_COOKIE_SESSAO, duracaoEmMs, opcoesCookie } from './cookie';
import { CadastroDto, LoginDto, RecuperarSenhaDto } from './dto';

interface RequisicaoAutenticada {
  usuario: UsuarioPublico;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('cadastro')
  cadastrar(@Body() dto: CadastroDto) {
    return this.auth.cadastrar(dto);
  }

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const resultado = await this.auth.login(dto);
    // O corpo continua trazendo o token para clientes de API (curl, testes);
    // o navegador usa o cookie httpOnly, que o JavaScript não consegue ler.
    res.cookie(NOME_COOKIE_SESSAO, resultado.access_token, {
      ...opcoesCookie(),
      maxAge: duracaoEmMs(process.env.JWT_EXPIRES_IN),
    });
    return resultado;
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(
    @Req() req: RequisicaoAutenticada,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.clearCookie(NOME_COOKIE_SESSAO, opcoesCookie());
    return this.auth.logout(req.usuario.id);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: RequisicaoAutenticada) {
    return req.usuario;
  }

  @Post('recuperar-senha')
  recuperarSenha(@Body() dto: RecuperarSenhaDto) {
    return this.auth.recuperarSenha(dto);
  }
}
