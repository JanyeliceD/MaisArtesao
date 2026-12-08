import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumber
} from 'class-validator';

export class CriarCategoriaDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ description: "Identificador da categoria.", example: 1 })
  id_categoria: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Nome da categoria.", example: "Cerâmica" })
  nome: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Descrição da categoria.", example: "Produtos artesanais em cerâmica." })
  descricao: string;
}