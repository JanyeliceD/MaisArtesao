import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional
} from 'class-validator';

export class AtualizarCategoriaDto {
  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ description: "Novo nome da categoria.", example: "Cerâmica" })
  nome?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ description: "Nova descrição da categoria.", example: "Produtos artesanais em cerâmica." })
  descricao?: string;
}