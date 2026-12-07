import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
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

export class CriarTecnologiaDto {
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O nome da tecnologia é obrigatório.' })
  nome!: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O slug não pode ser vazio.' })
  @Matches(SLUG_VALIDO, { message: 'Informe um slug válido.' })
  slug?: string;

  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'A descrição da tecnologia é obrigatória.' })
  descricao!: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  resumo?: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  versao?: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  icone?: string;

  @IsString()
  @IsNotEmpty({ message: 'A categoria é obrigatória.' })
  categoriaId!: string;

  @seDefinido()
  @IsBoolean()
  popular?: boolean;

  @seDefinido()
  @IsBoolean()
  recente?: boolean;
}

export class AtualizarTecnologiaDto {
  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O nome da tecnologia não pode ser vazio.' })
  nome?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'O slug não pode ser vazio.' })
  @Matches(SLUG_VALIDO, { message: 'Informe um slug válido.' })
  slug?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  @IsNotEmpty({ message: 'A descrição da tecnologia não pode ser vazia.' })
  descricao?: string;

  @seDefinido()
  @apararTexto()
  @IsString()
  resumo?: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  versao?: string;

  @IsOptional()
  @apararTexto()
  @IsString()
  icone?: string;

  @seDefinido()
  @IsString()
  @IsNotEmpty({ message: 'A categoria é obrigatória.' })
  categoriaId?: string;

  @seDefinido()
  @IsBoolean()
  popular?: boolean;

  @seDefinido()
  @IsBoolean()
  recente?: boolean;
}
