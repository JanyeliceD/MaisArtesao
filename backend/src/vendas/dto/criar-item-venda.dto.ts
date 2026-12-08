import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsPositive,
  Min,
} from 'class-validator';

export class CriarItemVendaDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @ApiProperty({ description: "ID do produto incluído na venda.", example: 1 })
  id_produto: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiProperty({ description: "Quantidade desejada do produto.", example: 2 })
  quantidade: number;
}