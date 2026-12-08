import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'E-mail cadastrado do usuário',
    example: 'usuario@email.com',
    format: 'email',
  })
  email: string;

  @ApiProperty({
    description: 'Senha cadastrada do usuário',
    example: 'senha123',
  })
  senha: string;
}