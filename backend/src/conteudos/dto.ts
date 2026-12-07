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

const SLUG_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function apararTexto() {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
}

function seDefinido() {
  return ValidateIf((_objeto, valor) => valor !== undefined);
}

export class CriarConteudoDto {
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'A tecnologia é obrigatória.' })
  tecnologiaId!: string;

  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O título do conteúdo é obrigatório.' })
  titulo!: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O slug não pode ser vazio.' })
  @Matches(SLUG_VALIDO, { message: 'Informe um slug válido.' })
  slug?: string;

  @IsString()
  @Matches(/\S/, { message: 'O texto do conteúdo é obrigatório.' })
  texto!: string;

  @seDefinido()
  @Type(() => Number)
  @IsInt({ message: 'A ordem deve ser um número inteiro.' })
  @Min(0, { message: 'A ordem deve ser maior ou igual a zero.' })
  ordem?: number;
}

export class AtualizarConteudoDto {
  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'A tecnologia é obrigatória.' })
  tecnologiaId?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O título do conteúdo não pode ser vazio.' })
  titulo?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O slug não pode ser vazio.' })
  @Matches(SLUG_VALIDO, { message: 'Informe um slug válido.' })
  slug?: string;

  @seDefinido()
  @IsString()
  @Matches(/\S/, { message: 'O texto do conteúdo não pode ser vazio.' })
  texto?: string;

  @seDefinido()
  @Type(() => Number)
  @IsInt({ message: 'A ordem deve ser um número inteiro.' })
  @Min(0, { message: 'A ordem deve ser maior ou igual a zero.' })
  ordem?: number;
}
