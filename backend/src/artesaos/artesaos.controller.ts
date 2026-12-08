
import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ArtesaoService } from './artesaos.service';
import { CriarArtesaoDto } from './dto/criar-artesao.dto';
import { AtualizarArtesaoDto } from './dto/atualizar-artesao.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

interface RequestAutenticado extends Request {
  user: {
    id_usuario: number;
    email: string;
    tipo_usuario: string;
  };
}

@ApiTags('Artesãos')
@Controller('artesaos')
export class ArtesaoController {
  constructor(
    private readonly artesaoService: ArtesaoService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Cadastra um novo registro." })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  criar(@Body() dto: CriarArtesaoDto) {
    return this.artesaoService.criar(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: "Lista os registros disponíveis conforme as permissões da rota." })
  @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
  listar() {
    return this.artesaoService.listar();
  }

  @Get('me')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ARTESAO')
    @ApiOperation({ summary: "Retorna o perfil do artesão autenticado." })
    @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
    @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
    @ApiBearerAuth('access-token')
    @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
    @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
    meuPerfil(@Req() req: RequestAutenticado) {
    return this.artesaoService.buscarPorUsuarioId(
        req.user.id_usuario,
    );
  }

  @Patch('me')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ARTESAO')
    @ApiOperation({ summary: "Atualiza o perfil do artesão autenticado." })
    @ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
    @ApiResponse({ status: 400, description: 'Dados inválidos ou operação não permitida.' })
    @ApiBearerAuth('access-token')
    @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
    @ApiResponse({ status: 403, description: 'Acesso não permitido para este perfil.' })
    atualizarMeuPerfil(
    @Req() req: RequestAutenticado,
    @Body() dto: AtualizarArtesaoDto,
    ) {
    return this.artesaoService.atualizarMeuPerfil(
        req.user.id_usuario,
        dto,
    );
}
}
