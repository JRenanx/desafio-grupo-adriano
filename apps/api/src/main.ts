import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
  });
  const logger = new Logger('Bootstrap');

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: process.env.NODE_ENV === 'production'
      ? ['http://localhost:3000']
      : true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  const config = new DocumentBuilder()
    .setTitle('Carteira Digital API')
    .setDescription(
      'API de carteira financeira digital com depósito, transferência, PIX e estorno. Moeda: BRL.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Autenticação', 'Registro, login e gerenciamento de tokens')
    .addTag('Conta', 'Dados da conta digital (banco, agência, número)')
    .addTag('Carteira', 'Consulta de saldo')
    .addTag('Transações', 'Depósito, transferência, estorno e histórico')
    .addTag('PIX', 'Gerenciamento de chaves PIX e transferência via PIX')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.API_PORT || 3001;
  await app.listen(port);
  logger.log(`🚀 API rodando em http://localhost:${port}`);
  logger.log(`📚 Swagger em http://localhost:${port}/api/docs`);
}

bootstrap();
