import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CriarProdutoDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ description: "ID do usuário artesão responsável. Para ARTESAO, o backend utiliza o usuário autenticado.", example: 2 })
  id_artesao?: number;

  @IsInt()
  @Min(1)
  @ApiProperty({ description: "ID da categoria do produto.", example: 1 })
  id_categoria: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @ApiProperty({ description: "Nome do produto (máximo 150 caracteres).", example: "Vaso artesanal" })
  nome: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @ApiProperty({ description: "Descrição do produto (mínimo 5 caracteres).", example: "Vaso feito manualmente em cerâmica." })
  descricao: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @ApiProperty({ description: "Preço unitário. Deve ser maior que zero.", example: 45.9 })
  preco: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @ApiProperty({ description: "Quantidade inicial em estoque.", example: 10 })
  quantidade_estoque: number;

  @IsOptional()
  @IsString()
  @IsUrl({ require_protocol: true })
  @ApiPropertyOptional({ description: "URL absoluta da imagem do produto.", example: "https://exemplo.com/imagem.jpg" })
  imagem_url?: string;
}