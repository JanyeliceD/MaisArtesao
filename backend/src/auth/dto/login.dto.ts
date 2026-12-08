
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'E-mail cadastrado do usuário',
    example: 'usuario@email.com',
    format: 'email',
  })
  @IsEmail({}, {
    message: 'Informe um e-mail válido',
  })
  email: string;

  @ApiProperty({
    description: 'Senha cadastrada do usuário',
    example: 'senha123',
  })
  @IsString()
  @IsNotEmpty({
    message: 'A senha é obrigatória',
  })
  senha: string;
}
