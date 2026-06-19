import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/PrismaService';
import { DomainExceptionFilter } from '../../src/presentation/http/filters/DomainExceptionFilter';
import { validationExceptionFactory } from '../../src/presentation/http/validation';

/**
 * Arranca la app Nest+Fastify completa para tests de integración (HTTP real vía supertest).
 * Requiere una base PostgreSQL accesible vía DATABASE_URL (ej: docker compose up -d db).
 */
export async function bootstrapTestApp(): Promise<{
  app: NestFastifyApplication;
  prisma: PrismaService;
}> {
  process.env.JWT_INTERNAL_SECRET ??= 'test_internal_secret';
  process.env.JWT_EXTERNAL_SECRET ??= 'test_external_secret';
  process.env.MAIL_TRANSPORT ??= 'dev';

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(new DomainExceptionFilter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  const prisma = app.get(PrismaService);
  return { app, prisma };
}

/** Limpia todas las tablas en orden de FKs. */
export async function resetDb(prisma: PrismaService): Promise<void> {
  await prisma.movimientoTramite.deleteMany();
  await prisma.comentarioTramite.deleteMany();
  await prisma.documentoTramite.deleteMany();
  await prisma.tramite.deleteMany();
  await prisma.magicToken.deleteMany();
  await prisma.tipoTramite.deleteMany();
  await prisma.usuarioExterno.deleteMany();
  await prisma.usuarioInterno.deleteMany();
  await prisma.area.deleteMany();
}

export const IDS = {
  areaMesa: '11111111-1111-4111-8111-111111111111',
  areaLegal: '22222222-2222-4222-8222-222222222222',
  operador: 'a0000000-0000-4000-8000-000000000003',
  supervisor: 'a0000000-0000-4000-8000-000000000004',
  juan: 'e0000000-0000-4000-8000-000000000001',
  maria: 'e0000000-0000-4000-8000-000000000002',
  tipoExterno: 'c0000000-0000-4000-8000-000000000001',
};

/** Fixtures mínimos para los flujos de integración. */
export async function seedMinimo(prisma: PrismaService): Promise<void> {
  const bcrypt = await import('bcryptjs');
  const passwordHash = await bcrypt.hash('externo123', 10);

  await prisma.area.createMany({
    data: [
      { id: IDS.areaMesa, nombre: 'Mesa', codigo: 'MESA' },
      { id: IDS.areaLegal, nombre: 'Legal', codigo: 'LEGAL' },
    ],
  });
  await prisma.usuarioInterno.createMany({
    data: [
      {
        id: IDS.operador,
        nombre: 'Oscar',
        email: 'operador@org.com',
        areaId: IDS.areaMesa,
        rol: 'OPERADOR',
        azureObjectId: 'oid-op',
      },
      {
        id: IDS.supervisor,
        nombre: 'Sergio',
        email: 'supervisor@org.com',
        areaId: IDS.areaMesa,
        rol: 'SUPERVISOR',
        azureObjectId: 'oid-sup',
      },
    ],
  });
  await prisma.usuarioExterno.createMany({
    data: [
      {
        id: IDS.juan,
        nombre: 'Juan',
        email: 'juan@empresa.com',
        documento: '1',
        estado: 'ACTIVO',
        passwordHash,
      },
      {
        id: IDS.maria,
        nombre: 'Maria',
        email: 'maria@externa.com',
        documento: '2',
        estado: 'ACTIVO',
        passwordHash,
      },
    ],
  });
  await prisma.tipoTramite.create({
    data: {
      id: IDS.tipoExterno,
      codigo: 'ALTA_PROVEEDOR',
      nombre: 'Alta Proveedor',
      activo: true,
      requiereExterno: false,
      permiteInicioExterno: true,
      slaHoras: 72,
      areaInicialId: IDS.areaMesa,
    },
  });
}
