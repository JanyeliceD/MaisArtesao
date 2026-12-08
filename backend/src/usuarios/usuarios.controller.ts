import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { CriarUsuarioDto } from './dto/criar-usuario.dto';
import { AtualizarUsuarioDto } from './dto/atualizar-usuario.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ForbiddenException } from '@nestjs/common';
import { TipoUsuario } from './enums/tipo-usuario.enum';

@ApiTags("Usuários")
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly service: UsuariosService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get()
  @ApiOperation({ summary: "Lista os registros disponíveis conforme as permissões da rota." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listar() {
    return this.service.listar();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get(':id')
  @ApiOperation({ summary: "Busca um registro pelo identificador." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @ApiOperation({ summary: "Cadastra um novo registro." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  criar(@Body() dto: CriarUsuarioDto) {
    if (dto.tipo_usuario !== TipoUsuario.CLIENTE) {
      throw new ForbiddenException(
        'Este tipo de usuário não pode ser cadastrado por esta rota.',
      );
    }

    return this.service.criar(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id')
  @ApiOperation({ summary: "Atualiza os dados do registro informado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarUsuarioDto,
  ) {
    return this.service.atualizar(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id/desativar')
  @ApiOperation({ summary: "Desativa o registro informado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  desativar(@Param('id', ParseIntPipe) id: number) {
    return this.service.desativar(id);
  }
}