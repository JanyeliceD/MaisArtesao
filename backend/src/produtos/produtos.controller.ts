import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
  Req,
} from '@nestjs/common';

import { ProdutosService } from './produtos.service';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';
import { AtualizarProdutoComEstoqueDto } from './dto/atualizar-produto-com-estoque.dto';  
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Request } from 'express';

interface RequestAutenticado extends Request {
  user: {
    id_usuario: number;
    email: string;
    tipo_usuario: string;
  };
}

@ApiTags("Produtos")
@Controller('produtos')
export class ProdutosController {
  constructor(
    private readonly service: ProdutosService,
  ) {}

  @Get()
  @ApiOperation({ summary: "Lista os registros disponíveis conforme as permissões da rota." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listar() {
    return this.service.listar();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO')
  @ApiOperation({ summary: "Lista os produtos vinculados ao artesão autenticado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listarMeusProdutos(@Req() req: RequestAutenticado) {
    return this.service.listarPorArtesao(req.user.id_usuario);
  }

  @Get(':id')
  @ApiOperation({ summary: "Busca um registro pelo identificador." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO', 'ADMIN')
  @ApiOperation({ summary: "Cadastra um novo registro." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  criar(
    @Body() dto: CriarProdutoDto,
    @Req() req: RequestAutenticado,
  ) {
    if (req.user.tipo_usuario === 'ARTESAO') {
      dto.id_artesao = req.user.id_usuario;
  }

    return this.service.criar(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO', 'ADMIN')
  @ApiOperation({ summary: "Atualiza os dados do registro informado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarProdutoComEstoqueDto,
    @Req() req: RequestAutenticado,
  ) {
    return this.service.atualizar(id, dto, req.user);
  }

  @Patch(':id/desativar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO', 'ADMIN')
  @ApiOperation({ summary: "Desativa o registro informado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  desativar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.desativar(id);
  }
}