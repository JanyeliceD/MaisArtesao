import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  IsEnum,
} from 'class-validator';
import { TipoUsuario } from '../enums/tipo-usuario.enum';

export class AtualizarUsuarioDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: "Novo nome do usuário.", example: "Maria da Silva" })
  nome?: string;

  @IsOptional()
  @IsEmail()
  @ApiPropertyOptional({ description: "Novo e-mail do usuário.", example: "maria@email.com" })
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  @ApiPropertyOptional({ description: "Nova senha com no mínimo 6 caracteres.", example: "senha123" })
  senha?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: "Novo telefone.", example: "(84) 99999-9999" })
  telefone?: string;

  @IsOptional()
  @IsEnum(TipoUsuario)
  @ApiPropertyOptional({ description: "Novo tipo de perfil.", enum: TipoUsuario, example: TipoUsuario.CLIENTE })
  tipo_usuario?: TipoUsuario;

  @IsOptional()
  @ApiPropertyOptional({ description: "Define se a conta permanece ativa.", example: true })
  ativo?: boolean;
}