import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pagamento } from './pagamento.entity';
import { Venda } from '../vendas/venda.entity';
import { TipoUsuario } from '../usuarios/enums/tipo-usuario.enum';
import { UsuarioAutenticado } from '../auth/interfaces/usuario-autenticado.interface';

@Injectable()
export class PagamentosService {
  constructor(
    @InjectRepository(Pagamento)
    private readonly pagamentosRepository: Repository<Pagamento>,

    @InjectRepository(Venda)
    private readonly vendasRepository: Repository<Venda>,
  ) {}

  /*
 * Lista os pagamentos relacionados ao usuário autenticado.
 */
  async listarMeus(usuario: UsuarioAutenticado) {
    const query = this.pagamentosRepository
      .createQueryBuilder('pagamento')
      .innerJoin('pagamento.venda', 'venda');

    if (usuario.tipo_usuario === TipoUsuario.CLIENTE) {
      query
        .innerJoin('venda.cliente', 'cliente')
        .innerJoin('cliente.usuario', 'clienteUsuario')
        .where('clienteUsuario.id_usuario = :idUsuario', {
          idUsuario: usuario.id_usuario,
        });
    } else if (usuario.tipo_usuario === TipoUsuario.ARTESAO) {
      query
        .innerJoin('venda.itens', 'item')
        .innerJoin('item.produto', 'produto')
        .innerJoin('produto.artesao', 'usuarioArtesao')
        .where('usuarioArtesao.id_usuario = :idUsuario', {
          idUsuario: usuario.id_usuario,
        })
        .distinct(true);
    } else if (usuario.tipo_usuario !== TipoUsuario.ADMIN) {
      throw new ForbiddenException(
        'Você não tem permissão para consultar pagamentos.',
      );
    }

    return query
      .orderBy('pagamento.dataPagamento', 'DESC')
      .getMany();
  }

  /*
 * Lista os pagamentos de uma venda específica.
 */
async listarPorVenda(
  idVenda: number,
  usuario: UsuarioAutenticado,
) {
  const venda = await this.vendasRepository.findOne({
    where: { idVenda },
    relations: {
      cliente: {
        usuario: true,
      },
      itens: {
        produto: {
          artesao: true,
        },
      },
    },
  });

  if (!venda) {
    throw new NotFoundException('Venda não encontrada.');
  }

  // Verifica se o usuário pode acessar a venda.
  if (usuario.tipo_usuario === TipoUsuario.CLIENTE) {
    if (
      venda.cliente?.usuario?.id_usuario !== usuario.id_usuario
    ) {
      throw new ForbiddenException(
        'Você não tem permissão para consultar esses pagamentos.',
      );
    }
  } else if (usuario.tipo_usuario === TipoUsuario.ARTESAO) {
    const possuiProdutoDoArtesao = venda.itens?.some(
      (item) =>
        item.produto?.artesao?.id_usuario === usuario.id_usuario,
    );

    if (!possuiProdutoDoArtesao) {
      throw new ForbiddenException(
        'Você não tem permissão para consultar esses pagamentos.',
      );
    }
  } else if (usuario.tipo_usuario !== TipoUsuario.ADMIN) {
    throw new ForbiddenException(
      'Você não tem permissão para consultar pagamentos.',
    );
  }

  return this.pagamentosRepository.find({
    where: { idVenda },
    order: {
      dataPagamento: 'DESC',
    },
  });
}
}