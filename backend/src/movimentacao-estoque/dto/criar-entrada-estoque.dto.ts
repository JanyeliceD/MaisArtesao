import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CriarEntradaEstoqueDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiProperty({ description: "ID do produto que receberá entrada.", example: 1 })
  idProduto: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiProperty({ description: "Quantidade inteira a adicionar.", example: 5 })
  quantidade: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @ApiPropertyOptional({ description: "Motivo da entrada (opcional).", example: "Reposição de estoque" })
  motivo?: string;
}