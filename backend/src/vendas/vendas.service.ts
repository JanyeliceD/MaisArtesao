import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Venda } from './venda.entity';
import { ItemVenda } from './item-venda.entity';
import { Pagamento } from '../pagamentos/pagamento.entity';
import { Produto } from '../produtos/produto.entity';
import { Artesao } from '../artesaos/artesao.entity';
import { Cliente } from '../clientes/cliente.entity';
import { MovimentacaoEstoque } from '../movimentacao-estoque/movimentacao-estoque.entity';
import { TipoMovimentacao } from '../movimentacao-estoque/enums/tipo-movimentacao.enum';
import { CriarVendaVitrineDto } from './dto/criar-venda-vitrine.dto';
import { CriarVendaPresencialDto } from './dto/criar-venda-presencial.dto';

import { FormaPagamento } from '../pagamentos/enums/forma-pagamento.enum';
import { StatusPagamento } from '../pagamentos/enums/status-pagamento.enum';
import { Usuario } from '../usuarios/usuario.entity';

type UsuarioAutenticado = {
  id_usuario: number;
  email: string;
  tipo_usuario: string;
};

type ItemSolicitado = {
  id_produto: number;
  quantidade: number;
};

@Injectable()
export class VendasService {
  // Percentual inicial de comissão: 15%.
  private readonly percentualComissao = 15;

  constructor(
    @InjectRepository(Venda)
    private readonly vendasRepository: Repository<Venda>,
    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,
    private readonly dataSource: DataSource,
  ) {}

  // Compra realizada por um cliente pela vitrine.
  async criarPelaVitrine(
    dto: CriarVendaVitrineDto,
    usuario: UsuarioAutenticado,
  ) {
    return this.criarVenda(
      dto.itens,
      dto.forma_pagamento,
      usuario,
      'VITRINE',
      undefined,
    );
  }

  // Venda registrada presencialmente pelo artesão.
  async criarPresencial(
    dto: CriarVendaPresencialDto,
    usuario: UsuarioAutenticado,
  ) {
    return this.criarVenda(
      dto.itens,
      dto.forma_pagamento,
      usuario,
      'PRESENCIAL',
      dto.id_cliente,
    );
  }
  async listarMinhasVendas(idUsuario: number) {
  return this.vendasRepository.find({
    where: {
      cliente: {
        idUsuario,
      },
    },
    relations: {
      cliente: true,
      itens: {
        produto: true,
      },
      pagamentos: true,
    },
    order: {
      dataVenda: 'DESC',
    },
  });
}
  async listarVendasDoArtesao(idUsuario: number) {
  return this.vendasRepository
    .createQueryBuilder('venda')
    .innerJoin('venda.itens', 'item')
    .innerJoin('item.produto', 'produto')
    .innerJoin('produto.artesao', 'artesaoUsuario')
    .leftJoinAndSelect('venda.cliente', 'cliente')
    .leftJoinAndSelect('cliente.usuario', 'clienteUsuario')
    .leftJoinAndSelect('venda.artesao', 'artesao')
    .leftJoinAndSelect('artesao.usuario', 'artesaoPerfil')
    .leftJoinAndSelect('venda.itens', 'itens')
    .leftJoinAndSelect('itens.produto', 'produtoDetalhe')
    .leftJoinAndSelect('venda.pagamentos', 'pagamentos')
    .where('artesaoUsuario.id_usuario = :idUsuario', {
      idUsuario,
    })
    .distinct(true)
    .orderBy('venda.dataVenda', 'DESC')
    .getMany();
}

  async gerarRelatorioAdmin(
    dataInicio?: string,
    dataFim?: string,
  ) {
    // 1. Validação dos filtros de período.
    const validarData = (data?: string): boolean => {
      if (!data) return true;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
        return false;
      }

      const [ano, mes, dia] = data.split('-').map(Number);
      const dataValidada = new Date(Date.UTC(ano, mes - 1, dia));

      return (
        dataValidada.getUTCFullYear() === ano &&
        dataValidada.getUTCMonth() === mes - 1 &&
        dataValidada.getUTCDate() === dia
      );
    };

    if (!validarData(dataInicio) || !validarData(dataFim)) {
      throw new BadRequestException(
        'Informe datas válidas no formato YYYY-MM-DD.',
      );
    }

    if (dataInicio && dataFim && dataInicio > dataFim) {
      throw new BadRequestException(
        'A data inicial não pode ser posterior à data final.',
      );
    }

    // O limite final é exclusivo: início do dia seguinte.
    const obterDiaSeguinte = (data: string): string => {
      const [ano, mes, dia] = data.split('-').map(Number);
      const proximoDia = new Date(
        Date.UTC(ano, mes - 1, dia + 1),
      );

      return [
        proximoDia.getUTCFullYear(),
        String(proximoDia.getUTCMonth() + 1).padStart(2, '0'),
        String(proximoDia.getUTCDate()).padStart(2, '0'),
      ].join('-');
    };

    // 2. Consulta das vendas.
    // Somente vendas concluídas entram no resumo financeiro.

    const vendasQuery = this.vendasRepository
      .createQueryBuilder('venda')
      .leftJoinAndSelect('venda.cliente', 'cliente')
      .leftJoinAndSelect('cliente.usuario', 'clienteUsuario')
      .leftJoinAndSelect('venda.artesao', 'artesao')
      .leftJoinAndSelect('artesao.usuario', 'artesaoUsuario')
      .leftJoinAndSelect('venda.itens', 'itens')
      .leftJoinAndSelect('itens.produto', 'produto')
      .leftJoinAndSelect('produto.artesao', 'produtoArtesao')
      .leftJoinAndSelect('venda.pagamentos', 'pagamentos')
      .where('venda.status = :status', {
        status: 'CONCLUIDA',
      })
      .orderBy('venda.dataVenda', 'DESC');

    if (dataInicio) {
      vendasQuery.andWhere(
        'venda.dataVenda >= :dataInicio',
        {
          dataInicio: `${dataInicio} 00:00:00`,
        },
      );
    }

    if (dataFim) {
      vendasQuery.andWhere(
        'venda.dataVenda < :dataFim',
        {
          dataFim: `${obterDiaSeguinte(dataFim)} 00:00:00`,
        },
      );
    }

    const vendas = await vendasQuery.getMany();

    // 3. Consulta das movimentações de estoque.

    const movRepository =
      this.dataSource.getRepository(MovimentacaoEstoque);

    const movQuery = movRepository
      .createQueryBuilder('mov')
      .leftJoinAndSelect('mov.produto', 'produto')
      .leftJoinAndSelect('produto.artesao', 'artesao')
      .orderBy('mov.dataMovimentacao', 'DESC');

    if (dataInicio) {
      movQuery.andWhere(
        'mov.dataMovimentacao >= :dataInicio',
        {
          dataInicio: `${dataInicio} 00:00:00`,
        },
      );
    }

    if (dataFim) {
      movQuery.andWhere(
        'mov.dataMovimentacao < :dataFim',
        {
          dataFim: `${obterDiaSeguinte(dataFim)} 00:00:00`,
        },
      );
    }

    const movimentacoes = await movQuery.getMany();

    // 4. Consolidação financeira.
    // Utiliza centavos para evitar erros de arredondamento.

    let faturamentoCentavos = 0;
    let comissaoCentavos = 0;
    let repasseCentavos = 0;

    type ResumoArtesao = {
      idArtesao: number;
      nomeArtesao: string;
      especialidade: string;
      qtdVendas: number;
      qtdPecasVendidas: number;
      faturamentoCentavos: number;
      comissaoCentavos: number;
      repasseCentavos: number;
      vendasIds: Set<number>;
    };

    const resumoPorArtesaoMap = new Map<
      number,
      ResumoArtesao
    >();

    const artesoes = await this.dataSource
      .getRepository(Artesao)
      .find({
        relations: {
          usuario: true,
        },
      });

    const artesoesPorUsuario = new Map(
      artesoes.map((artesao) => [
        artesao.usuario.id_usuario,
        artesao,
      ]),
    );

    for (const venda of vendas) {
      for (const item of venda.itens ?? []) {
        const quantidade = Number(item.quantidade);

        const precoCentavos = Math.round(
          Number(item.precoUnitario) * 100,
        );

        const valorItemCentavos =
          precoCentavos * quantidade;

        const comissaoItemCentavos = Math.round(
          Number(item.valorComissao ?? 0) * 100,
        );

        const repasseItemCentavos = Math.round(
          Number(item.valorRepasse ?? 0) * 100,
        );

        // O financeiro geral é calculado independentemente
        // de o perfil do artesão estar disponível.
        faturamentoCentavos += valorItemCentavos;
        comissaoCentavos += comissaoItemCentavos;
        repasseCentavos += repasseItemCentavos;

        // Identifica o usuário proprietário do produto.
        const usuarioArtesao = item.produto?.artesao;

        if (!usuarioArtesao) {
          continue;
        }

        // Localiza o cadastro complementar do artesão.
        const artesao = artesoesPorUsuario.get(
          usuarioArtesao.id_usuario,
        );

        if (!artesao) {
          continue;
        }

        const idArtesao = artesao.id_artesao;

        let resumo = resumoPorArtesaoMap.get(idArtesao);

        if (!resumo) {
          resumo = {
            idArtesao,
            nomeArtesao: artesao.usuario.nome,
            especialidade: artesao.especialidade,
            qtdVendas: 0,
            qtdPecasVendidas: 0,
            faturamentoCentavos: 0,
            comissaoCentavos: 0,
            repasseCentavos: 0,
            vendasIds: new Set<number>(),
          };

          resumoPorArtesaoMap.set(idArtesao, resumo);
        }

        // Uma venda é contabilizada uma única vez
        // para cada artesão, mesmo que tenha vários itens.
        resumo.vendasIds.add(venda.idVenda);

        resumo.qtdPecasVendidas += quantidade;
        resumo.faturamentoCentavos += valorItemCentavos;
        resumo.comissaoCentavos += comissaoItemCentavos;
        resumo.repasseCentavos += repasseItemCentavos;
      }
    }

    // 5. Finaliza o consolidado por artesão.

    const resumoPorArtesao = Array.from(
      resumoPorArtesaoMap.values(),
    )
      .map((artesao) => ({
        idArtesao: artesao.idArtesao,
        nomeArtesao: artesao.nomeArtesao,
        especialidade: artesao.especialidade,
        qtdVendas: artesao.vendasIds.size,
        qtdPecasVendidas: artesao.qtdPecasVendidas,
        faturamento: artesao.faturamentoCentavos / 100,
        comissao: artesao.comissaoCentavos / 100,
        repasse: artesao.repasseCentavos / 100,
      }))
      .sort((a, b) =>
        a.nomeArtesao.localeCompare(b.nomeArtesao),
      );

    // 6. Consolidação das movimentações de estoque.

    const entradas = movimentacoes.filter(
      (mov) =>
        mov.tipoMovimentacao === TipoMovimentacao.ENTRADA,
    );

    const saidas = movimentacoes.filter(
      (mov) =>
        mov.tipoMovimentacao === TipoMovimentacao.SAIDA,
    );

    const totalEntradas = entradas.reduce(
      (total, mov) => total + Number(mov.quantidade),
      0,
    );

    const totalSaidas = saidas.reduce(
      (total, mov) => total + Number(mov.quantidade),
      0,
    );

    // 7. Monta o histórico detalhado de vendas.

    const vendasDetalhadas = vendas.map((venda) => {
      const artesoesDaVenda = new Map<
        number,
        { idUsuario: number; nome: string }
      >();

      for (const item of venda.itens ?? []) {
        const usuarioArtesao = item.produto?.artesao;

        if (usuarioArtesao) {
          artesoesDaVenda.set(usuarioArtesao.id_usuario, {
            idUsuario: usuarioArtesao.id_usuario,
            nome: usuarioArtesao.nome,
          });
        }
      }

      const listaArtesoes = Array.from(artesoesDaVenda.values());

      return {
        idVenda: venda.idVenda,
        dataVenda: venda.dataVenda,
        status: venda.status,
        idCliente: venda.idCliente,

        nomeCliente:
          venda.cliente?.usuario?.nome ?? 'Cliente não identificado',

        // Compatibilidade com o campo antigo.
        idArtesao:
          listaArtesoes.length === 1
            ? listaArtesoes[0].idUsuario
            : null,

        // Exibe todos os artesãos envolvidos na venda.
        nomeArtesao:
          listaArtesoes.length > 0
            ? listaArtesoes.map((artesao) => artesao.nome).join(', ')
            : venda.artesao?.usuario?.nome ?? 'Artesão não identificado',

        artesoes: listaArtesoes,

        valorTotal: Number(venda.valorTotal),

        itens: (venda.itens ?? []).map((item) => ({
          idProduto: item.idProduto,
          nomeProduto: item.produto?.nome ?? 'Produto não identificado',

          idArtesao: item.produto?.artesao?.id_usuario ?? null,

          nomeArtesao:
            item.produto?.artesao?.nome ?? 'Artesão não identificado',

          quantidade: Number(item.quantidade),
          precoUnitario: Number(item.precoUnitario),
          valorComissao: Number(item.valorComissao ?? 0),
          valorRepasse: Number(item.valorRepasse ?? 0),
        })),

        pagamentos: (venda.pagamentos ?? []).map((pagamento) => ({
          idPagamento: pagamento.idPagamento,
          formaPagamento: pagamento.formaPagamento,
          valor: Number(pagamento.valor),
          status: pagamento.status,
        })),
      };
    });

    // 8. Retorna os dados para o frontend gerar o PDF.

    return {
      periodo: {
        dataInicio: dataInicio ?? null,
        dataFim: dataFim ?? null,
        geradoEm: new Date(),
      },

      resumo: {
        quantidadeVendas: vendas.length,
        faturamentoBruto: faturamentoCentavos / 100,
        comissaoTotal: comissaoCentavos / 100,
        repasseTotal: repasseCentavos / 100,
        totalEntradas,
        totalSaidas,
        quantidadeMovimentacoes: movimentacoes.length,
      },

      artesoes: resumoPorArtesao,

      movimentacoes: movimentacoes.map((mov) => ({
        dataMovimentacao: mov.dataMovimentacao,
        tipoMovimentacao: mov.tipoMovimentacao,
        quantidade: Number(mov.quantidade),
        motivo: mov.motivo,
        idProduto: mov.idProduto,
        nomeProduto: mov.produto?.nome ?? 'Produto não identificado',
        idArtesao: mov.produto?.artesao?.id_usuario ?? null,
        nomeArtesao:
          mov.produto?.artesao?.nome ??
          'Artesão não identificado',
      })),

      vendas: vendasDetalhadas,
    };
  }

  private async criarVenda(
    itensSolicitados: ItemSolicitado[],
    formaPagamento: FormaPagamento,
    usuario: UsuarioAutenticado,
    origem: 'VITRINE' | 'PRESENCIAL',
    idCliente?: number,
  ) {
    if (!itensSolicitados?.length) {
      throw new BadRequestException(
        'A venda precisa possuir pelo menos um item.',
      );
    }

    // Não permite repetir o mesmo produto na lista.
    const idsProdutos = itensSolicitados.map(
      (item) => item.id_produto,
    );

    if (new Set(idsProdutos).size !== idsProdutos.length) {
      throw new BadRequestException(
        'Não informe o mesmo produto mais de uma vez.',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const produtosRepository = manager.getRepository(Produto);
      const artesoesRepository = manager.getRepository(Artesao);
      const clientesRepository = manager.getRepository(Cliente);
      const vendasRepository = manager.getRepository(Venda);
      const itensRepository = manager.getRepository(ItemVenda);
      const usuariosRepository = manager.getRepository(Usuario);
      const pagamentosRepository = manager.getRepository(Pagamento);
      const movimentacoesRepository =
        manager.getRepository(MovimentacaoEstoque);

      // 1. Identifica o cliente, quando aplicável.
      let cliente: Cliente | null = null;

      if (origem === 'VITRINE') {
        cliente = await clientesRepository.findOne({
          where: {
            idUsuario: usuario.id_usuario,
          },
          relations: {
            usuario: true,
          } 
      
        });
    
        
        if (!cliente) {
          const usuarioBanco = await usuariosRepository.findOne({
            where: {
              id_usuario: usuario.id_usuario,
            },
          });

          if (!usuarioBanco) {
            throw new NotFoundException('Usuário não encontrado.');
          }

          if (!usuarioBanco.ativo) {
            throw new ForbiddenException('Usuário inativo.');
          }

          if (!usuarioBanco.cpf) {
            throw new BadRequestException(
              'É necessário ter um CPF cadastrado no perfil para concluir a compra.',
            );
          }

          const clientePorCpf = await clientesRepository.findOne({
            where: {
              cpf: usuarioBanco.cpf,
            },
          });

          if (clientePorCpf) {
            throw new BadRequestException(
              'Este CPF já está associado a outro cadastro de cliente.',
            );
          }

          const novoCliente = clientesRepository.create({
            idUsuario: usuarioBanco.id_usuario,
            cpf: usuarioBanco.cpf,
            endereco: usuarioBanco.endereco ?? null,
            usuario: usuarioBanco,
          });

          cliente = await clientesRepository.save(novoCliente);
        }

        } else if (idCliente !== undefined) {
     cliente = await clientesRepository.findOne({
       where: {
         idCliente: idCliente,
       },
     });

     if (!cliente) {
       throw new NotFoundException('Cliente não encontrado.');
     }
   }
      
      // 2. Na venda presencial, identifica o artesão pelo JWT.
      let artesaoAutenticado: Artesao | null = null;

      if (origem === 'PRESENCIAL') {
        artesaoAutenticado = await artesoesRepository.findOne({
          where: {
            usuario: {
              id_usuario: usuario.id_usuario,
            },
          },
          relations: {
            usuario: true,
          },
        });

        if (!artesaoAutenticado) {
          throw new NotFoundException(
            'Perfil de artesão não encontrado.',
          );
        }

        if (!artesaoAutenticado.usuario.ativo) {
          throw new ForbiddenException(
            'O perfil do artesão está inativo.',
          );
        }
      }

      // 3. Busca e bloqueia os produtos em ordem de ID.
      // Isso evita alterações simultâneas no mesmo estoque.
      const produtos = new Map<number, Produto>();

      const idsOrdenados = [...idsProdutos].sort(
        (a, b) => a - b,
      );

      for (const idProduto of idsOrdenados) {
        const produto = await produtosRepository
          .createQueryBuilder('produto')
          .leftJoinAndSelect('produto.artesao', 'artesao')
          .where('produto.id_produto = :idProduto', {
            idProduto,
          })
          .setLock('pessimistic_write', undefined, ['produto'])
          .getOne();

        if (!produto) {
          throw new NotFoundException(
            `Produto ${idProduto} não encontrado.`,
          );
        }

        if (produto.status !== 'ativo') {
          throw new BadRequestException(
            `O produto "${produto.nome}" está inativo.`,
          );
        }

        if (!produto.artesao?.ativo) {
          throw new BadRequestException(
            `O artesão do produto "${produto.nome}" está inativo.`,
          );
        }

        produtos.set(idProduto, produto);
      }

      // 4. Confirma que todos os produtos pertencem ao mesmo artesão.
      const idsUsuariosArtesoes = new Set(
        [...produtos.values()].map(
          (produto) => produto.artesao.id_usuario,
        ),
      );

      const idUsuarioArtesao = [...idsUsuariosArtesoes][0];

      // 5. Verifica se o artesão autenticado é proprietário dos produtos.
      if (origem === 'PRESENCIAL') {
        const produtos = [
          ...idsUsuariosArtesoes,
        ].some(
          (idUsuarioArtesao) => 
            idUsuarioArtesao !== usuario.id_usuario,
        );

        if (produtos) {
          throw new ForbiddenException(
            'Você não pode registrar uma venda de produtos que não são seus.',
          );
        }
      }

      // 6. Localiza o perfil de artesão responsável pela venda.
      let artesao: Artesao | null;

      if (idsUsuariosArtesoes.size === 1) {
        const idUsuarioArtesao = [...idsUsuariosArtesoes][0];
      }
        artesao = await artesoesRepository.findOne({
              where: {
                usuario: {
                  id_usuario: idUsuarioArtesao,
                },
              },
              relations: {
                usuario: true,
              },
            });

      if (!artesao) {
        throw new NotFoundException(
          'Perfil do artesão responsável pela venda não encontrado.',
        );
      }

      if (!artesao.usuario.ativo) {
        throw new BadRequestException(
          'O artesão responsável pela venda está inativo.',
        );
      }

      // 7. Valida estoque e calcula os valores.
      let totalCentavos = 0;

      const itensCalculados = itensSolicitados.map((item) => {
        const produto = produtos.get(item.id_produto)!;

        if (
          !Number.isInteger(item.quantidade) ||
          item.quantidade <= 0
        ) {
          throw new BadRequestException(
            'A quantidade dos itens deve ser maior que zero.',
          );
        }

        if (produto.quantidade_estoque < item.quantidade) {
          throw new BadRequestException(
            `Estoque insuficiente para "${produto.nome}". Disponível: ${produto.quantidade_estoque}.`,
          );
        }

        // Converte o preço para centavos para evitar erros
        // comuns de arredondamento em operações com dinheiro.
        const precoCentavos = Math.round(
          Number(produto.preco) * 100,
        );

        const subtotalCentavos =
          precoCentavos * item.quantidade;

        const comissaoCentavos = Math.round(
          subtotalCentavos * this.percentualComissao / 100,
        );

        const repasseCentavos =
          subtotalCentavos - comissaoCentavos;

        totalCentavos += subtotalCentavos;

        return {
          produto,
          quantidade: item.quantidade,
          precoUnitario: (precoCentavos / 100).toFixed(2),
          subtotal: (subtotalCentavos / 100).toFixed(2),
          percentualComissao: this.percentualComissao.toFixed(2),
          valorComissao: (comissaoCentavos / 100).toFixed(2),
          valorRepasse: (repasseCentavos / 100).toFixed(2),
        };
      });

      // 8. Cria a venda.
      const venda = vendasRepository.create({
        cliente,
        idCliente: cliente?.idCliente ?? null,
        artesao: artesao ?? null,
        idArtesao: artesao.id_artesao,
        valorTotal: (totalCentavos / 100).toFixed(2),
        status: 'CONCLUIDA',
      });

      const vendaSalva = await vendasRepository.save(venda);

      // 9. Cria os itens e registra as saídas de estoque.
      const itensSalvos: ItemVenda[] = [];

      for (const item of itensCalculados) {
        const produto = item.produto;

        const itemVenda = itensRepository.create({
          venda: vendaSalva,
          idVenda: vendaSalva.idVenda,
          produto,
          idProduto: produto.id_produto,
          quantidade: item.quantidade,
          precoUnitario: item.precoUnitario,
          percentualComissao: item.percentualComissao,
          valorComissao: item.valorComissao,
          valorRepasse: item.valorRepasse,
        });

        itensSalvos.push(
          await itensRepository.save(itemVenda),
        );

        produto.quantidade_estoque -= item.quantidade;

        await produtosRepository.save(produto);

        const movimentacao = movimentacoesRepository.create({
          produto,
          idProduto: produto.id_produto,
          tipoMovimentacao: TipoMovimentacao.SAIDA,
          quantidade: item.quantidade,
          motivo: `Venda #${vendaSalva.idVenda}`,
        });

        await movimentacoesRepository.save(movimentacao);
      }

      // 10. Registra o pagamento da venda.
      const pagamento = pagamentosRepository.create({
        venda: vendaSalva,
        idVenda: vendaSalva.idVenda,
        formaPagamento,
        valor: (totalCentavos / 100).toFixed(2),
        status: StatusPagamento.APROVADO,
      });

      const pagamentoSalvo =
        await pagamentosRepository.save(pagamento);

      // 11. Retorna somente os dados necessários.
      return {
        mensagem: 'Venda registrada com sucesso.',
        venda: {
          id_venda: vendaSalva.idVenda,
          origem,
          idCliente: cliente?.idCliente ?? null,
          id_artesao: artesao?.id_artesao ?? null,
          data_venda: vendaSalva.dataVenda,
          valor_total: (totalCentavos / 100).toFixed(2),
          status: vendaSalva.status,
          itens: itensSalvos.map((item) => ({
            id_item_venda: item.idItemVenda,
            id_produto: item.idProduto,
            quantidade: item.quantidade,
            preco_unitario: item.precoUnitario,
            percentual_comissao: item.valorComissao,
            valor_comissao: item.valorComissao,
            valor_repasse: item.valorRepasse,
          })),
          pagamento: {
            id_pagamento: pagamentoSalvo.idPagamento,
            forma_pagamento: pagamentoSalvo.formaPagamento,
            valor: pagamentoSalvo.valor,
            status: pagamentoSalvo.status,
          },
        },
        estoque_atualizado: itensCalculados.map((item) => ({
            id_produto: item.produto.id_produto,
            nome: item.produto.nome,
            quantidade_estoque: item.produto.quantidade_estoque,
        })),
      };
    });
  }
}