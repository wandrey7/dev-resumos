import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { UsuarioPublico, usuarioPublico } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './dto';

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(): Promise<UsuarioPublico[]> {
    const usuarios = await this.prisma.usuario.findMany({
      orderBy: { criadoEm: 'asc' },
    });
    return usuarios.map((usuario) => usuarioPublico(usuario));
  }

  async criar(dto: CriarUsuarioDto): Promise<UsuarioPublico> {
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
        perfil: dto.perfil ?? Perfil.usuario,
      },
    });
    return usuarioPublico(usuario);
  }

  async atualizar(
    id: string,
    dto: AtualizarUsuarioDto,
  ): Promise<UsuarioPublico> {
    const atual = await this.prisma.usuario.findUnique({ where: { id } });
    if (!atual) {
      throw new NotFoundException('O usuário selecionado não foi encontrado.');
    }

    const data: {
      nome?: string;
      email?: string;
      perfil?: Perfil;
      senhaHash?: string;
    } = {};

    if (dto.nome !== undefined) data.nome = dto.nome.trim();

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const existente = await this.prisma.usuario.findUnique({
        where: { email },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException({
          message: 'Este e-mail já está cadastrado.',
          campo: 'email',
        });
      }
      data.email = email;
    }

    if (dto.perfil !== undefined && dto.perfil !== atual.perfil) {
      if (atual.perfil === Perfil.admin && dto.perfil !== Perfil.admin) {
        const admins = await this.prisma.usuario.count({
          where: { perfil: Perfil.admin },
        });
        if (admins <= 1) {
          throw new BadRequestException(
            'Não é possível remover o perfil do único administrador cadastrado.',
          );
        }
      }
      data.perfil = dto.perfil;
    }

    if (dto.senha) {
      data.senhaHash = await bcrypt.hash(dto.senha, 10);
    }

    const usuario = await this.prisma.usuario.update({ where: { id }, data });
    return usuarioPublico(usuario);
  }

  async excluir(
    id: string,
    usuarioAtualId: string,
  ): Promise<{ mensagem: string }> {
    if (id === usuarioAtualId) {
      throw new BadRequestException(
        'Não é possível excluir o usuário conectado.',
      );
    }

    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) {
      throw new NotFoundException('O usuário selecionado não foi encontrado.');
    }

    if (usuario.perfil === Perfil.admin) {
      const admins = await this.prisma.usuario.count({
        where: { perfil: Perfil.admin },
      });
      if (admins <= 1) {
        throw new BadRequestException(
          'Não é possível excluir o único administrador cadastrado.',
        );
      }
    }

    await this.prisma.usuario.delete({ where: { id } });
    return { mensagem: 'Usuário excluído com sucesso.' };
  }
}
