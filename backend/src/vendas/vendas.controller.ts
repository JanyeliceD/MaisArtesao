import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Get,
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';

import { VendasService } from './vendas.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TipoUsuario } from '../usuarios/enums/tipo-usuario.enum';
import { CriarVendaVitrineDto } from './dto/criar-venda-vitrine.dto';
import { CriarVendaPresencialDto } from './dto/criar-venda-presencial.dto';
import { Request } from 'express';
import { UsuarioAutenticado } from '../auth/interfaces/usuario-autenticado.interface';
import { Usuario } from '../usuarios/usuario.entity';

interface RequestAutenticado extends Request {
  user: UsuarioAutenticado;
}

@ApiTags("Vendas")
@Controller('vendas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VendasController {
  constructor(
    private readonly vendasService: VendasService,
  ) {}

  // Compra realizada pela vitrine.
  @Post('vitrine')
  @Roles(TipoUsuario.CLIENTE, TipoUsuario.ARTESAO, TipoUsuario.ADMIN)
  @ApiOperation({ summary: "Registra uma compra realizada pela vitrine." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  criarPelaVitrine(
    @Body() dto: CriarVendaVitrineDto,
    @Req() req: RequestAutenticado,
  ) {
    return this.vendasService.criarPelaVitrine(
      dto,
      req.user,
    );
  }

  @Get('minhas')
  @UseGuards(JwtAuthGuard) // use o mesmo guard que você já usa na rota de criar venda pela vitrine
  @ApiOperation({ summary: "Lista as vendas relacionadas ao usuário autenticado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  async listarMinhasVendas(@Req() req: any) {
    const idUsuario = Number(
      req.user?.id_usuario ?? req.user?.idUsuario ?? req.user?.sub ?? req.user?.id,
    );
    return this.vendasService.listarMinhasVendas(idUsuario);
  }

  // Venda presencial registrada pelo artesão.
  @Post('presencial')
  @Roles(TipoUsuario.ARTESAO)
  @ApiOperation({ summary: "Registra uma venda presencial do artesão." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  criarPresencial(
    @Body() dto: CriarVendaPresencialDto,
    @Req() req: RequestAutenticado,
  ) {
    return this.vendasService.criarPresencial(
      dto,
      req.user,
    );
  } 

  @Get('artesao')
  @Roles(TipoUsuario.ARTESAO)
  @ApiOperation({ summary: "Lista as vendas que contêm produtos do artesão autenticado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listarVendasDoArtesao(@Req() req: RequestAutenticado) {
    return this.vendasService.listarVendasDoArtesao(req.user.id_usuario);
  }

  @Get('relatorio-admin')
  @Roles(TipoUsuario.ADMIN)
  @ApiOperation({ summary: "Gera o relatório administrativo de vendas no período informado." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  @ApiQuery({ name: 'dataInicio', required: false, description: 'Data inicial do período (YYYY-MM-DD).', example: '2026-01-01' })
  @ApiQuery({ name: 'dataFim', required: false, description: 'Data final do período (YYYY-MM-DD).', example: '2026-12-31' })
  gerarRelatorioAdmin(
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim') dataFim?: string,
  ) {
    return this.vendasService.gerarRelatorioAdmin(
      dataInicio,
      dataFim,
    );
  }
}