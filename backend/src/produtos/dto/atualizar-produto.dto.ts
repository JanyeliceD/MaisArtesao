import { ApiPropertyOptional } from '@nestjs/swagger';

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
}
