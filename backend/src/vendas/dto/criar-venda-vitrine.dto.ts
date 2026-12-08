import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CriarItemVendaDto } from './criar-item-venda.dto';
import { FormaPagamento } from '../../pagamentos/enums/forma-pagamento.enum';

export class CriarVendaVitrineDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CriarItemVendaDto)
  @ApiProperty({ description: "Lista de produtos e quantidades da compra.", type: [CriarItemVendaDto], example: [{ id_produto: 1, quantidade: 2 }] })
  itens: CriarItemVendaDto[];

  @IsIn(['PIX', 'DINHEIRO', 'CARTAO_CREDITO'])
  @ApiProperty({ description: "Forma de pagamento selecionada.", enum: ['PIX', 'DINHEIRO', 'CARTAO_CREDITO'], example: 'PIX' })
  forma_pagamento: FormaPagamento;
}