import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './categoria.entity';
import { CriarCategoriaDto } from './dto/criar-categoria.dto';
import { AtualizarCategoriaDto } from './dto/atualizar-categoria.dto';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

const CACHE_KEY_CATEGORIAS = 'categorias:lista';

const TTL_CATEGORIAS_MS = 30_000;

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria)
    private readonly repository: Repository<Categoria>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  private async invalidarCacheCategorias(): Promise<void> {
    await this.cacheManager.del(
      CACHE_KEY_CATEGORIAS,
    );
  }

  async criar(dto: CriarCategoriaDto) {
    const existente = await this.repository.findOne({
      where: { nome: dto.nome },
    });

    if (existente) {
      throw new ConflictException('Categoria já cadastrada');
    }

    const categoria = this.repository.create(dto);

    await this.invalidarCacheCategorias();
    
    return this.repository.save(categoria);
  }

  async listar() {
    const categoriasCache = await this.cacheManager.get<Categoria[]>(CACHE_KEY_CATEGORIAS);

    if (categoriasCache !== undefined && categoriasCache !== null) {
      console.log('CACHE HIT: categorias:lista');

      return categoriasCache;
    }

    console.log('CACHE MISS: categorias:lista');

    //consultar no banco de dados
    const categorias = await this.repository.find();
    await this.cacheManager.set(CACHE_KEY_CATEGORIAS, categorias, TTL_CATEGORIAS_MS, );

    return categorias;
  }

  async buscarPorId(id: number) {
    const categoria = await this.repository.findOne({
      where: { id_categoria: id },
    });

    if (!categoria) {
      throw new NotFoundException('Categoria não encontrada');
    }

    return categoria;
  }

  async atualizar(id: number, dto: AtualizarCategoriaDto) {
    const categoria = await this.buscarPorId(id);

    Object.assign(categoria, dto);

    await this.invalidarCacheCategorias();

    return this.repository.save(categoria);
  }
}