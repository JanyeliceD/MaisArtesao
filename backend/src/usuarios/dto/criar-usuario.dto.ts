import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsEnum,
} from 'class-validator';
import { TipoUsuario } from '../enums/tipo-usuario.enum';

export class CriarUsuarioDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Nome completo do usuário.", example: "Maria da Silva" })
  nome: string;

  @IsEmail()
  @ApiProperty({ description: "E-mail único do usuário.", example: "maria@email.com" })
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
  @ApiProperty({ description: "CPF do usuário.", example: "12345678900" })
  cpf: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: "Endereço do usuário.", example: "Rua das Flores, 100, Currais Novos/RN" })
  endereco: string;

  @IsEnum(TipoUsuario)
  @IsNotEmpty()
  @ApiProperty({ description: "Tipo de perfil. Nesta rota, somente CLIENTE é permitido.", enum: TipoUsuario, example: TipoUsuario.CLIENTE })
  tipo_usuario: TipoUsuario;
}