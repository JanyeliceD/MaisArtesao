import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('MaisArtesao API')
    .setDescription(
      `
      API do sistema MaisArtesao.

      Sistema web para gerenciamento e comercialização
      de produtos do Centro de Artesanato de Currais Novos - RN.

      A API disponibiliza funcionalidades de autenticação,
      gerenciamento de usuários, artesãos, clientes,
      produtos, categorias, vendas, pagamentos,
      estoque e relatórios administrativos.
      `,
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const swaggerDocument = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup('docs', app, swaggerDocument, {
    jsonDocumentUrl: 'docs-json',
    customSiteTitle: 'MaisArtesao API - Documentação',
  });

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();