import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { Usuario } from './usuarios/usuario.entity';
import { UsuariosModule } from './usuarios/usuarios.module';
import { AuthModule } from './auth/auth.module';
import { Produto } from './produtos/produto.entity';
import { Categoria } from './categorias/categoria.entity';
import { ProdutosModule } from './produtos/produtos.module';
import { CategoriasModule } from './categorias/categorias.module';
import { Artesao } from './artesaos/artesao.entity';
import { ArtesaoService } from './artesaos/artesaos.service';
import { ArtesaoModule } from './artesaos/artesaos.module';
import { Pagamento } from './pagamentos/pagamento.entity';
import { Cliente } from './clientes/cliente.entity';
import { MovimentacaoEstoque } from './movimentacao-estoque/movimentacao-estoque.entity';
import { ItemVenda } from './vendas/item-venda.entity';
import { Venda } from './vendas/venda.entity';
import { VendasModule } from './vendas/vendas.module';
import { CacheModule } from '@nestjs/cache-manager';

const entities = [
  Usuario,
  Produto,
  Categoria,
  Artesao,
  MovimentacaoEstoque,
  ItemVenda,
  Venda,
  Cliente,
  Pagamento,
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const databaseUrl = process.env.DATABASE_URL;

        if (databaseUrl) {
          return {
            type: 'postgres',
            url: databaseUrl,
            ssl: { rejectUnauthorized: false },
            entities,
            synchronize: true,
          };
        }

        return {
          type: 'postgres',
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PORT),
          username: process.env.DB_USERNAME,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_DATABASE,
          entities,
          synchronize: true,
        };
      },
    }),
    
    CacheModule.register({
      isGlobal: true,
    }),

    UsuariosModule,
    AuthModule,
    ProdutosModule,
    CategoriasModule,
    ArtesaoModule,
    VendasModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}