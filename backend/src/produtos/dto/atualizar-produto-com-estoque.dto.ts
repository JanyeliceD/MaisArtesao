import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

import { AtualizarProdutoDto } from './atualizar-produto.dto';

export class AtualizarProdutoComEstoqueDto extends PartialType(
  AtualizarProdutoDto,
) {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'A quantidade em estoque deve ser um número inteiro.' })
  @Min(0, { message: 'A quantidade em estoque não pode ser negativa.' })
  @ApiPropertyOptional({ description: "Nova quantidade em estoque. Campo opcional.", example: 12 })
  quantidade_estoque?: number;
}