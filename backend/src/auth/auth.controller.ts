import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { UsuarioPublico, JwtAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';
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
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@Req() req: RequisicaoAutenticada) {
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
