import { ApiProperty } from '@nestjs/swagger';

export class LoginRespostaDto {
  @ApiProperty({
    description: 'Token JWT para acessar rotas protegidas',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;
}