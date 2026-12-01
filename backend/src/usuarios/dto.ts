import { Perfil } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

const EMAIL_INVALIDO = 'Informe um endereço de e-mail válido.';
const SENHA_CURTA = 'A senha deve ter no mínimo 8 caracteres.';

export class CriarUsuarioDto {
  @IsString()
  @MinLength(3, { message: 'O nome deve ter no mínimo 3 caracteres.' })
  nome!: string;

  @IsEmail({}, { message: EMAIL_INVALIDO })
  email!: string;

  @IsString()
  @MinLength(8, { message: SENHA_CURTA })
  senha!: string;

  @IsOptional()
  @IsEnum(Perfil, { message: 'Perfil inválido.' })
  perfil?: Perfil;
}

export class AtualizarUsuarioDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'O nome não pode ser vazio.' })
  nome?: string;

  @IsOptional()
  @IsEmail({}, { message: EMAIL_INVALIDO })
  email?: string;

  @IsOptional()
  @IsEnum(Perfil, { message: 'Perfil inválido.' })
  perfil?: Perfil;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: SENHA_CURTA })
  senha?: string;
}
