import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AtualizarArtesaoDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @ApiPropertyOptional({ description: "Nova especialidade do artesão.", example: "Bordado" })
  especialidade?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: "Novo telefone de contato.", example: "(84) 99999-9999" })
  telefone?: string;
}