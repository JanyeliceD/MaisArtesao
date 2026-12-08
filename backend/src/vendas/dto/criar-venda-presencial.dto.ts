import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CriarItemVendaDto } from './criar-item-venda.dto';
import { FormaPagamento } from '../../pagamentos/enums/forma-pagamento.enum';

export class CriarVendaPresencialDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ description: "ID do cliente, quando identificado. Campo opcional.", example: 3 })
  id_cliente?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CriarItemVendaDto)
  @ApiProperty({ description: "Lista de produtos e quantidades da venda presencial.", type: [CriarItemVendaDto], example: [{ id_produto: 1, quantidade: 2 }] })
  itens: CriarItemVendaDto[];

  @IsIn(['PIX', 'DINHEIRO', 'CARTAO_CREDITO'])
  @ApiProperty({ description: "Forma de pagamento da venda presencial.", enum: ['PIX', 'DINHEIRO', 'CARTAO_CREDITO'], example: 'DINHEIRO' })
  forma_pagamento: FormaPagamento;
}