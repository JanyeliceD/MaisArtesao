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

export class CriarSaidaEstoqueDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiProperty({ description: "ID do produto que terá saída.", example: 1 })
  idProduto: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiProperty({ description: "Quantidade inteira a retirar.", example: 2 })
  quantidade: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @ApiPropertyOptional({ description: "Motivo da saída (opcional).", example: "Venda presencial" })
  motivo?: string;
}