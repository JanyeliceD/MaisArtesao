import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';

import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsInt,
  IsPositive,
  IsOptional,
  Min,
} from 'class-validator';

export class AtualizarProdutoDto {
  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ description: "Novo nome do produto.", example: "Vaso artesanal" })
  nome?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ description: "Nova descrição do produto.", example: "Vaso feito manualmente em cerâmica." })
  descricao?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @IsOptional()
  @ApiPropertyOptional({ description: "Novo preço unitário.", example: 45.9 })
  preco?: number;

  @IsInt()
  @IsPositive()
  @IsOptional()
  @ApiPropertyOptional({ description: "ID do usuário artesão responsável.", example: 2 })
  id_artesao?: number;

  @IsInt()
  @IsPositive()
  @IsOptional()
  @ApiPropertyOptional({ description: "ID da categoria.", example: 1 })
  id_categoria?: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: "URL da imagem do produto.", example: "https://exemplo.com/imagem.jpg" })
  imagem_url?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'A quantidade em estoque deve ser um número inteiro.' })
  @Min(0, { message: 'A quantidade em estoque não pode ser negativa.' })
  @ApiPropertyOptional({ description: "Nova quantidade em estoque. Campo opcional.", example: 12 })
  quantidade_estoque?: number;
}
