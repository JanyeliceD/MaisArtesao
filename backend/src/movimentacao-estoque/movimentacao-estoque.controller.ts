import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Request } from 'express';
import { MovimentacaoEstoqueService } from './movimentacao-estoque.service';
import { CriarEntradaEstoqueDto } from './dto/criar-entrada-estoque.dto';
import { CriarSaidaEstoqueDto } from './dto/criar-saida-estoque.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

interface RequestAutenticado extends Request {
  user: {
    id_usuario: number;
    email: string;
    tipo_usuario: string;
  };
}

@ApiTags("Movimentações de estoque")
@Controller('movimentacoes-estoque')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MovimentacaoEstoqueController {
  constructor(
    private readonly service: MovimentacaoEstoqueService,
  ) {}

  @Post('entrada')
  @Roles('ARTESAO', 'ADMIN')
  @ApiOperation({ summary: "Registra uma entrada e atualiza o saldo do estoque." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  registrarEntrada(
    @Body() dto: CriarEntradaEstoqueDto,
    @Req() req: RequestAutenticado,
  ) {
    return this.service.registrarEntrada(dto, req.user);
  }

  @Post('saida')
  @Roles('ARTESAO', 'ADMIN')
  @ApiOperation({ summary: "Registra uma saída e atualiza o saldo do estoque." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  registrarSaida(
    @Body() dto: CriarSaidaEstoqueDto,
    @Req() req: RequestAutenticado,
  ) {
    return this.service.registrarSaida(dto, req.user);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: "Lista todas as movimentações de estoque (administrador)." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listarTodas() {
    return this.service.listarTodas();
  }

  @Get('minhas')
  @Roles('ARTESAO')
  @ApiOperation({ summary: "Lista as movimentações dos produtos do artesão autenticado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listarMinhas(@Req() req: RequestAutenticado) {
    return this.service.listarMinhas(req.user.id_usuario);
  }

  @Get('produto/:id')
  @Roles('ARTESAO', 'ADMIN')
  @ApiOperation({ summary: "Lista o histórico de movimentações de um produto." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'id', description: 'Identificador do registro.', example: 1 })
  listarPorProduto(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestAutenticado,
  ) {
    return this.service.listarPorProduto(id, req.user);
  }
}