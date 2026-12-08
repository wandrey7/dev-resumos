import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Perfil } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { UsuarioPublico, usuarioPublico } from './auth.guards';
import { CadastroDto, LoginDto, RecuperarSenhaDto } from './dto';

const MENSAGEM_RECUPERACAO =
  'Se o e-mail existir, enviaremos as instruções para redefinição de senha.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async cadastrar(dto: CadastroDto): Promise<UsuarioPublico> {
    const email = dto.email.trim().toLowerCase();
    const existente = await this.prisma.usuario.findUnique({
      where: { email },
    });
    if (existente) {
      throw new ConflictException({
        message: 'Este e-mail já está cadastrado.',
        campo: 'email',
      });
    }

    const usuario = await this.prisma.usuario.create({
      data: {
        nome: dto.nome.trim(),
        email,
        senhaHash: await bcrypt.hash(dto.senha, 10),
        perfil: Perfil.usuario,
      },
    });
    return usuarioPublico(usuario);
  }

  async login(dto: LoginDto): Promise<{
    access_token: string;
    usuario: UsuarioPublico;
  }> {
    const email = dto.email.trim().toLowerCase();
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });
    const senhaConfere =
      usuario && (await bcrypt.compare(dto.senha, usuario.senhaHash));

    if (!usuario || !senhaConfere) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    const access_token = await this.jwt.signAsync({
      sub: usuario.id,
      ver: usuario.tokenVersion,
    });
    return { access_token, usuario: usuarioPublico(usuario) };
  }

  async logout(usuarioId: string): Promise<{ mensagem: string }> {
    // Incrementa a versão: qualquer token emitido antes deste logout deixa de valer.
    await this.prisma.usuario.update({
      where: { id: usuarioId },
      data: { tokenVersion: { increment: 1 } },
    });
    return { mensagem: 'Sessão encerrada com sucesso.' };
  }

  // Envio simulado: a resposta é sempre genérica para não revelar cadastros.
  // A redefinição real exigiria um token enviado por e-mail; por isso não há
  // endpoint que troque a senha apenas com o e-mail informado.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  recuperarSenha(_dto: RecuperarSenhaDto): { mensagem: string } {
    return { mensagem: MENSAGEM_RECUPERACAO };
  }
}
