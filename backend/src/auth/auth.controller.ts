import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginRespostaDto } from './dto/login-resposta.dto';

@ApiTags('Autenticação')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post('login')
  @ApiOperation({
    summary: 'Realizar login',
    description:
      'Autentica o usuário utilizando e-mail e senha e retorna um token JWT.',
  })
  @ApiBody({
    type: LoginDto,
  })
  @ApiResponse({
    status: 200,
    description: 'Login realizado com sucesso',
    type: LoginRespostaDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Credenciais inválidas',
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(
      dto.email,
      dto.senha,
    );
  }
}