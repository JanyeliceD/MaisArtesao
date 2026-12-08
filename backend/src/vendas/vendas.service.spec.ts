import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import type { VendasService as VendasServiceType } from './vendas.service';
import type { Venda } from './venda.entity';
import type { Usuario } from '../usuarios/usuario.entity';
import { FormaPagamento } from '../pagamentos/enums/forma-pagamento.enum';
import { StatusPagamento } from '../pagamentos/enums/status-pagamento.enum';

const mockProdutosRepo = {
  createQueryBuilder: jest.fn(),
  save: jest.fn(),
};
const mockArtesoesRepo = { findOne: jest.fn() };
const mockClientesRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};
const mockVendasRepo = { create: jest.fn(), save: jest.fn() };
const mockItensRepo = { create: jest.fn(), save: jest.fn() };
const mockUsuariosRepo = { findOne: jest.fn() };
const mockPagamentosRepo = { create: jest.fn(), save: jest.fn() };
const mockMovimentacoesRepo = { create: jest.fn(), save: jest.fn() };

const managerMock = {
  getRepository: jest.fn((entity: { name?: string }) => {
    switch (entity?.name) {
      case 'Produto':
        return mockProdutosRepo;
      case 'Artesao':
        return mockArtesoesRepo;
      case 'Cliente':
        return mockClientesRepo;
      case 'Venda':
        return mockVendasRepo;
      case 'ItemVenda':
        return mockItensRepo;
      case 'Usuario':
        return mockUsuariosRepo;
      case 'Pagamento':
        return mockPagamentosRepo;
      case 'MovimentacaoEstoque':
        return mockMovimentacoesRepo;
      default:
        return {};
    }
  }),
};

const mockDataSource = {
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
jest.unstable_mockModule('../produtos/produto.entity', () => ({
  Produto: class Produto {},
}));
jest.unstable_mockModule('./venda.entity', () => ({
  Venda: class Venda {},
}));
jest.unstable_mockModule('./item-venda.entity', () => ({
  ItemVenda: class ItemVenda {},
}));
jest.unstable_mockModule('../pagamentos/pagamento.entity', () => ({
  Pagamento: class Pagamento {},
}));
jest.unstable_mockModule(
  '../movimentacao-estoque/movimentacao-estoque.entity',
  () => ({
    MovimentacaoEstoque: class MovimentacaoEstoque {},
  }),
);

const { VendasService } = await import('./vendas.service');

describe('VendasService', () => {
  let service: VendasServiceType;
  let vendasRepository: {
    find: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let queryBuilderArtesao: {
    innerJoin: jest.Mock;
    leftJoinAndSelect: jest.Mock;
    where: jest.Mock;
    distinct: jest.Mock;
    orderBy: jest.Mock;
    getMany: jest.Mock;
  };

  const criarQueryBuilderMock = (produtoRetorno: unknown) => ({
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    setLock: jest.fn().mockReturnThis(),
    getOne: jest.fn().mockResolvedValue(produtoRetorno),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    let itemSeq = 1;

    queryBuilderArtesao = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      distinct: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };

    vendasRepository = {
      find: jest.fn(),
      createQueryBuilder: jest.fn(() => queryBuilderArtesao),
    };

    mockProdutosRepo.save.mockImplementation((p) => Promise.resolve(p));
    mockClientesRepo.create.mockImplementation((d) => d);
    mockClientesRepo.save.mockImplementation((d: object) =>
      Promise.resolve({ idCliente: 1, ...d }),
    );
    mockVendasRepo.create.mockImplementation((d) => d);
    mockVendasRepo.save.mockImplementation((d: object) =>
      Promise.resolve({
        idVenda: 10,
        dataVenda: new Date('2026-12-01T12:00:00Z'),
        ...d,
      }),
    );
    mockItensRepo.create.mockImplementation((d) => d);
    mockItensRepo.save.mockImplementation((d: object) =>
      Promise.resolve({ idItemVenda: itemSeq++, ...d }),
    );
    mockPagamentosRepo.create.mockImplementation((d) => d);
    mockPagamentosRepo.save.mockImplementation((d: object) =>
      Promise.resolve({
        idPagamento: 50,
        status: StatusPagamento.APROVADO,
        ...d,
      }),
    );
    mockMovimentacoesRepo.create.mockImplementation((d) => d);
    mockMovimentacoesRepo.save.mockImplementation((d) => Promise.resolve(d));
    mockDataSource.transaction.mockImplementation(
      (cb: (m: typeof managerMock) => unknown) => cb(managerMock),
    );

    service = new VendasService(
      vendasRepository as unknown as Repository<Venda>,
      mockUsuariosRepo as unknown as Repository<Usuario>,
      mockDataSource as unknown as DataSource,
    );
  });

  it('deve registrar venda pela vitrine e atualizar estoque', async () => {
    mockClientesRepo.findOne.mockResolvedValue({
      idCliente: 7,
      idUsuario: 2,
      usuario: { id_usuario: 2, ativo: true },
    });
    mockProdutosRepo.createQueryBuilder.mockReturnValue(
      criarQueryBuilderMock({
        id_produto: 5,
        nome: 'Cerâmica Pintada',
        preco: '50.00',
        quantidade_estoque: 10,
        status: 'ativo',
        artesao: { id_usuario: 9, ativo: true },
      }),
    );
    mockArtesoesRepo.findOne.mockResolvedValue({
      id_artesao: 3,
      usuario: { id_usuario: 9, ativo: true },
    });

    const resultado = await service.criarPelaVitrine(
      {
        itens: [{ id_produto: 5, quantidade: 2 }],
        forma_pagamento: FormaPagamento.PIX,
      },
      { id_usuario: 2, email: 'cliente@teste.com', tipo_usuario: 'CLIENTE' },
    );

    expect(resultado.mensagem).toBe('Venda registrada com sucesso.');
    expect(resultado.venda.origem).toBe('VITRINE');
    expect(resultado.venda.valor_total).toBe('100.00');
    expect(resultado.estoque_atualizado[0].quantidade_estoque).toBe(8);
  });

  it('deve registrar venda presencial pelo artesão proprietário do produto', async () => {
    mockArtesoesRepo.findOne.mockResolvedValue({
      id_artesao: 3,
      usuario: { id_usuario: 9, ativo: true },
    });
    mockProdutosRepo.createQueryBuilder.mockReturnValue(
      criarQueryBuilderMock({
        id_produto: 5,
        nome: 'Cerâmica Pintada',
        preco: '50.00',
        quantidade_estoque: 6,
        status: 'ativo',
        artesao: { id_usuario: 9, ativo: true },
      }),
    );

    const resultado = await service.criarPresencial(
      {
        itens: [{ id_produto: 5, quantidade: 1 }],
        forma_pagamento: FormaPagamento.DINHEIRO,
      },
      { id_usuario: 9, email: 'artesao@teste.com', tipo_usuario: 'ARTESAO' },
    );

    expect(resultado.mensagem).toBe('Venda registrada com sucesso.');
    expect(resultado.venda.origem).toBe('PRESENCIAL');
    expect(resultado.venda.valor_total).toBe('50.00');
    expect(resultado.estoque_atualizado[0].quantidade_estoque).toBe(5);
  });

  it('deve bloquear venda quando estoque for insuficiente', async () => {
    mockClientesRepo.findOne.mockResolvedValue({
      idCliente: 7,
      idUsuario: 2,
      usuario: { id_usuario: 2, ativo: true },
    });
    mockProdutosRepo.createQueryBuilder.mockReturnValue(
      criarQueryBuilderMock({
        id_produto: 5,
        nome: 'Rede de Algodão',
        preco: '120.00',
        quantidade_estoque: 1,
        status: 'ativo',
        artesao: { id_usuario: 9, ativo: true },
      }),
    );
    mockArtesoesRepo.findOne.mockResolvedValue({
      id_artesao: 3,
      usuario: { id_usuario: 9, ativo: true },
    });

    await expect(
      service.criarPelaVitrine(
        {
          itens: [{ id_produto: 5, quantidade: 3 }],
          forma_pagamento: FormaPagamento.PIX,
        },
        { id_usuario: 2, email: 'cliente@teste.com', tipo_usuario: 'CLIENTE' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('deve bloquear venda presencial de produto que pertence a outro artesão', async () => {
    mockArtesoesRepo.findOne.mockResolvedValue({
      id_artesao: 3,
      usuario: { id_usuario: 9, ativo: true },
    });
    mockProdutosRepo.createQueryBuilder.mockReturnValue(
      criarQueryBuilderMock({
        id_produto: 8,
        nome: 'Bordado',
        preco: '30.00',
        quantidade_estoque: 5,
        status: 'ativo',
        artesao: { id_usuario: 99, ativo: true },
      }),
    );

    await expect(
      service.criarPresencial(
        {
          itens: [{ id_produto: 8, quantidade: 1 }],
          forma_pagamento: FormaPagamento.DINHEIRO,
        },
        { id_usuario: 9, email: 'artesao@teste.com', tipo_usuario: 'ARTESAO' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deve listar vendas do cliente e vendas do artesão', async () => {
    const vendasCliente = [{ idVenda: 1 }] as Venda[];
    const vendasArtesao = [{ idVenda: 2 }] as Venda[];

    vendasRepository.find.mockResolvedValueOnce(vendasCliente);
    queryBuilderArtesao.getMany.mockResolvedValueOnce(vendasArtesao);

    const listaCliente = await service.listarMinhasVendas(2);
    const listaArtesao = await service.listarVendasDoArtesao(9);

    expect(listaCliente).toEqual(vendasCliente);
    expect(listaArtesao).toEqual(vendasArtesao);
    expect(vendasRepository.find).toHaveBeenCalledTimes(1);
    expect(vendasRepository.createQueryBuilder).toHaveBeenCalledWith('venda');
  });
});