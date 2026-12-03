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

@Controller('produtos')
export class ProdutosController {
  constructor(
    private readonly service: ProdutosService,
  ) {}

  @Get()
  listar() {
    return this.service.listar();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO')
  listarMeusProdutos(@Req() req: RequestAutenticado) {
    return this.service.listarPorArtesao(req.user.id_usuario);
  }

  @Get(':id')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO', 'ADMIN')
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
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarProdutoComEstoqueDto,
    @Req() req: RequestAutenticado,
  ) {
    return this.service.atualizarComEstoque(id, dto, req.user);
  }

  @Patch(':id/desativar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ARTESAO', 'ADMIN')
  desativar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.desativar(id);
  }
}