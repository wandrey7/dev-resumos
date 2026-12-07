import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

const aparar = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CriarCategoriaDto {
  @Transform(aparar)
  @IsString({ message: 'O nome da categoria é obrigatório.' })
  @IsNotEmpty({ message: 'O nome da categoria é obrigatório.' })
  @MaxLength(80, { message: 'O nome deve ter no máximo 80 caracteres.' })
  nome!: string;

  @IsOptional()
  @Transform(aparar)
  @IsString({ message: 'A descrição deve ser um texto.' })
  @MaxLength(500, { message: 'A descrição deve ter no máximo 500 caracteres.' })
  descricao?: string;

  @IsOptional()
  @Transform(aparar)
  @IsString({ message: 'O ícone deve ser um texto.' })
  @MaxLength(40, { message: 'O ícone deve ter no máximo 40 caracteres.' })
  icone?: string;

  @IsOptional()
  @IsInt({ message: 'A ordem deve ser um número inteiro.' })
  @Min(0, { message: 'A ordem não pode ser negativa.' })
  ordem?: number;
}

export class AtualizarCategoriaDto {
  @IsOptional()
  @Transform(aparar)
  @IsString({ message: 'O nome da categoria deve ser um texto.' })
  @IsNotEmpty({ message: 'O nome da categoria não pode ser vazio.' })
  @MaxLength(80, { message: 'O nome deve ter no máximo 80 caracteres.' })
  nome?: string;

  @IsOptional()
  @Transform(aparar)
  @IsString({ message: 'A descrição deve ser um texto.' })
  @MaxLength(500, { message: 'A descrição deve ter no máximo 500 caracteres.' })
  descricao?: string;

  @IsOptional()
  @Transform(aparar)
  @IsString({ message: 'O ícone deve ser um texto.' })
  @MaxLength(40, { message: 'O ícone deve ter no máximo 40 caracteres.' })
  icone?: string;

  @IsOptional()
  @IsInt({ message: 'A ordem deve ser um número inteiro.' })
  @Min(0, { message: 'A ordem não pode ser negativa.' })
  ordem?: number;
}
