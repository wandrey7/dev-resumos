import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateIf,
} from 'class-validator';

function apararTexto() {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
}

function seDefinido() {
  return ValidateIf((_objeto, valor) => valor !== undefined);
}

export class CriarExemploDto {
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O conteúdo associado é obrigatório.' })
  conteudoId!: string;

  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O título do exemplo é obrigatório.' })
  titulo!: string;

  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'A linguagem é obrigatória.' })
  linguagem!: string;

  @IsString()
  @Matches(/\S/, { message: 'O código do exemplo é obrigatório.' })
  codigo!: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  explicacao?: string | null;

  @seDefinido()
  @Type(() => Number)
  @IsInt({ message: 'A ordem deve ser um número inteiro.' })
  @Min(0, { message: 'A ordem deve ser maior ou igual a zero.' })
  ordem?: number;
}

export class AtualizarExemploDto {
  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O conteúdo associado é obrigatório.' })
  conteudoId?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O título do exemplo não pode ser vazio.' })
  titulo?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'A linguagem não pode ser vazia.' })
  linguagem?: string;

  @seDefinido()
  @IsString()
  @Matches(/\S/, { message: 'O código do exemplo não pode ser vazio.' })
  codigo?: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  explicacao?: string | null;

  @seDefinido()
  @Type(() => Number)
  @IsInt({ message: 'A ordem deve ser um número inteiro.' })
  @Min(0, { message: 'A ordem deve ser maior ou igual a zero.' })
  ordem?: number;
}
