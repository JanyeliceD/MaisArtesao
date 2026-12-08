import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CriarArtesaoDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Nome completo do artesão.", example: "João da Silva" })
  nome: string;

  @IsEmail()
  @ApiProperty({ description: "E-mail de acesso.", example: "joao@email.com" })
  email: string;

  @IsString()
  @MinLength(6)
  @ApiProperty({ description: "Senha com no mínimo 6 caracteres.", example: "senha123" })
  senha: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Telefone para contato.", example: "(84) 99999-9999" })
  telefone: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "CPF do artesão.", example: "12345678900" })
  cpf: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Endereço do artesão.", example: "Rua das Flores, 100, Currais Novos/RN" })
  endereco: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @ApiProperty({ description: "Área de atuação do artesão.", example: "Cerâmica" })
  especialidade: string;
}