import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import type { ProdutosService as ProdutosServiceType } from './produtos.service';
import type { Produto } from './produto.entity';
import type { Usuario } from '../usuarios/usuario.entity';
import type { Categoria } from '../categorias/categoria.entity';

const mockTxProdutosRepo = { create: jest.fn(), save: jest.fn() };
const mockTxMovRepo = { create: jest.fn(), save: jest.fn() };

const managerMock = {
  getRepository: jest.fn((entity: { name?: string }) => {
    switch (entity?.name) {
      case 'Produto':
        return mockTxProdutosRepo;
      case 'MovimentacaoEstoque':
        return mockTxMovRepo;
      default:
        return {};
    }
  }),
};

const dataSource = {
  transaction: jest.fn(),
};

jest.unstable_mockModule('../usuarios/usuario.entity', () => ({
  Usuario: class Usuario {},
}));
jest.unstable_mockModule('../clientes/cliente.entity', () => ({
  Cliente: class Cliente {},
}));
jest.unstable_mockModule('../artesaos/artesao.entity', () => ({
  Artesao: class Artesao {},
}));
jest.unstable_mockModule('../categorias/categoria.entity', () => ({
  Categoria: class Categoria {},
}));
jest.unstable_mockModule('./produto.entity', () => ({
  Produto: class Produto {},
}));
jest.unstable_mockModule(
  '../movimentacao-estoque/movimentacao-estoque.entity',
  () => ({
    MovimentacaoEstoque: class MovimentacaoEstoque {},
  }),
);

const { ProdutosService } = await import('./produtos.service');

describe('ProdutosService', () => {
  let service: ProdutosServiceType;
  let produtosRepository: { find: jest.Mock; findOne: jest.Mock; save: jest.Mock };
  let usuariosRepository: { findOne: jest.Mock };
  let categoriasRepository: { findOne: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();

    produtosRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn().mockImplementation((p) => Promise.resolve(p)),
    };
    usuariosRepository = { findOne: jest.fn() };
    categoriasRepository = { findOne: jest.fn() };

    mockTxProdutosRepo.create.mockImplementation((d) => d);
    mockTxProdutosRepo.save.mockImplementation((d: object) =>
      Promise.resolve({
        id_produto: 101,
        status: 'ativo',
        ...d,
      }),
    );
    mockTxMovRepo.create.mockImplementation((d) => d);
    mockTxMovRepo.save.mockImplementation((d) => Promise.resolve(d));
    dataSource.transaction.mockImplementation(
      (cb: (m: typeof managerMock) => unknown) => cb(managerMock),
    );

    service = new ProdutosService(
      dataSource as unknown as DataSource,
      produtosRepository as unknown as Repository<Produto>,
      usuariosRepository as unknown as Repository<Usuario>,
      categoriasRepository as unknown as Repository<Categoria>,
    );
  });

  it('deve criar produto para artesão ativo e categoria existente registrando movimentação inicial', async () => {
    usuariosRepository.findOne.mockResolvedValue({
      id_usuario: 4,
      nome: 'Artesão Teste',
      tipo_usuario: 'ARTESAO',
      ativo: true,
      senha_hash: 'hash_secreto',
    });
    categoriasRepository.findOne.mockResolvedValue({
      id_categoria: 2,
      nome: 'Cerâmica',
    });

    const criado = await service.criar({
      nome: 'Vaso de Barro',
      descricao: 'Feito à mão',
      preco: 45,
      quantidade_estoque: 5,
      imagem_url: 'https://exemplo.com/vaso.jpg',
      id_artesao: 4,
      id_categoria: 2,
    } as never);

    expect(criado.id_produto).toBe(101);
    expect(mockTxMovRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idProduto: 101,
        quantidade: 5,
        motivo: 'Estoque inicial do cadastro do produto',
      }),
    );
    expect(mockTxMovRepo.save).toHaveBeenCalledTimes(1);
  });

  it('deve rejeitar criação se usuário não for artesão ativo', async () => {
    usuariosRepository.findOne.mockResolvedValue({
      id_usuario: 4,
      tipo_usuario: 'CLIENTE',
      ativo: true,
    });

    await expect(
      service.criar({
        nome: 'Peça',
        id_artesao: 4,
        id_categoria: 1,
      } as never),
    ).rejects.toThrow(BadRequestException);
  });

  it('deve rejeitar criação se categoria não existir', async () => {
    usuariosRepository.findOne.mockResolvedValue({
      id_usuario: 4,
      tipo_usuario: 'ARTESAO',
      ativo: true,
    });
    categoriasRepository.findOne.mockResolvedValue(null);

    await expect(
      service.criar({
        nome: 'Peça',
        id_artesao: 4,
        id_categoria: 99,
      } as never),
    ).rejects.toThrow(NotFoundException);
  });

  it('deve listar produtos ativos de um artesão', async () => {
    produtosRepository.find.mockResolvedValue([
      {
        id_produto: 10,
        nome: 'Peça 1',
        artesao: { id_usuario: 4, nome: 'Artesão', senha_hash: '123' },
      },
    ]);

    const lista = await service.listarPorArtesao(4);

    expect(lista).toHaveLength(1);
    expect(lista[0].id_produto).toBe(10);
    expect(produtosRepository.find).toHaveBeenCalledTimes(1);
  });

  it('deve buscar produto por ID quando existir e falhar quando não existir', async () => {
    produtosRepository.findOne.mockResolvedValueOnce({
      id_produto: 7,
      nome: 'Escultura',
      artesao: { id_usuario: 4, nome: 'Artesão', senha_hash: '123' },
    });

    const encontrado = await service.buscarPorId(7);
    expect(encontrado.id_produto).toBe(7);

    produtosRepository.findOne.mockResolvedValueOnce(null);
    await expect(service.buscarPorId(999)).rejects.toThrow(NotFoundException);
  });
});