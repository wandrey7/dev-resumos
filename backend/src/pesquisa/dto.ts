import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

export class PesquisaQueryDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Informe um termo de pesquisa.' })
  q!: string;
}
