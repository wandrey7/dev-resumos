import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

const EMAIL_INVALIDO = 'Informe um endereço de e-mail válido.';
const SENHA_CURTA = 'A senha deve ter no mínimo 8 caracteres.';

export class CadastroDto {
  @IsString()
  @MinLength(3, { message: 'O nome deve ter no mínimo 3 caracteres.' })
  nome!: string;

  @IsEmail({}, { message: EMAIL_INVALIDO })
  email!: string;

  @IsString()
  @MinLength(8, { message: SENHA_CURTA })
  senha!: string;
}

export class LoginDto {
  @IsEmail({}, { message: EMAIL_INVALIDO })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'A senha é obrigatória.' })
  senha!: string;
}

export class RecuperarSenhaDto {
  @IsEmail({}, { message: EMAIL_INVALIDO })
  email!: string;
}
