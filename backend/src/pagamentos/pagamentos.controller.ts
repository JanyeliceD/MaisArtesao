import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Get,
  Param,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';

import { PagamentosService } from './pagamentos.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TipoUsuario } from '../usuarios/enums/tipo-usuario.enum';
import { UsuarioAutenticado } from '../auth/interfaces/usuario-autenticado.interface';
import { Request } from 'express';

interface RequestAutenticado extends Request {
  user: UsuarioAutenticado;
}

@ApiTags("Pagamentos")
@Controller('pagamentos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PagamentosController {
  constructor(
    private readonly pagamentosService: PagamentosService,
  ) {}

  /* Lista os pagamentos relacionados ao usuário autenticado.*/
  @Get('meus')
  @Roles(
    TipoUsuario.ADMIN,
    TipoUsuario.ARTESAO,
    TipoUsuario.CLIENTE,
  )
  @ApiOperation({ summary: "Lista os pagamentos acessíveis ao usuário autenticado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listarMeus(@Req() req: RequestAutenticado) {
    return this.pagamentosService.listarMeus(req.user);
  }

  /* Lista os pagamentos de uma venda específica.*/
  @Get('venda/:idVenda')
  @Roles(
    TipoUsuario.ADMIN,
    TipoUsuario.ARTESAO,
    TipoUsuario.CLIENTE,
  )
  @ApiOperation({ summary: "Lista os pagamentos de uma venda, respeitando as permissões." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiParam({ name: 'idVenda', description: 'Identificador do registro.', example: 1 })
  listarPorVenda(
    @Param('idVenda', ParseIntPipe) idVenda: number,
    @Req() req: RequestAutenticado,
  ) {
    return this.pagamentosService.listarPorVenda(
      idVenda,
      req.user,
    );
  }
}