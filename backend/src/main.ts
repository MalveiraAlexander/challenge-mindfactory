import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './presentation/http/filters/DomainExceptionFilter';
import { validationExceptionFactory } from './presentation/http/validation';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ bodyLimit: 15 * 1024 * 1024 }), // 15MB para adjuntos base64
    { bufferLogs: false },
  );

  // Prefijo global /api (las URLs quedan /api/...).
  app.setGlobalPrefix('api');

  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
    credentials: true,
  });

  // Validación + transformación de DTOs. whitelist descarta props no declaradas.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      // Traduce los errores de validación a mensajes amigables en español.
      exceptionFactory: validationExceptionFactory,
    }),
  );

  // Manejo centralizado de excepciones (dominio -> HTTP).
  app.useGlobalFilters(new DomainExceptionFilter());

  // Swagger / OpenAPI en /api/docs.
  const config = new DocumentBuilder()
    .setTitle('BPM Trámites de Oficina — API')
    .setDescription('API de gestión de trámites internos/externos (Clean Architecture + DDD).')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.API_PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
  new Logger('Bootstrap').log(`API escuchando en http://localhost:${port}/api (docs en /api/docs)`);
}

void bootstrap();
