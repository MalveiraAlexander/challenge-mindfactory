import { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { PrismaService } from '../../src/infrastructure/prisma/PrismaService';
import { bootstrapTestApp, resetDb, seedMinimo, IDS } from './setup';

/**
 * Tests de integración E2E (HTTP real). Requieren PostgreSQL accesible vía DATABASE_URL.
 *   docker compose up -d db && npx prisma migrate deploy && npm run test:int
 */
describe('BPM Trámites (E2E)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let server: ReturnType<NestFastifyApplication['getHttpServer']>;

  let tokenJuan: string;
  let tokenMaria: string;
  let tokenOperador: string;

  beforeAll(async () => {
    const boot = await bootstrapTestApp();
    app = boot.app;
    prisma = boot.prisma;
    await resetDb(prisma);
    await seedMinimo(prisma);
    server = app.getHttpServer();

    tokenJuan = (
      await request(server)
        .post('/api/auth/external/login')
        .send({ email: 'juan@empresa.com', password: 'externo123' })
    ).body.accessToken;

    tokenMaria = (
      await request(server)
        .post('/api/auth/external/login')
        .send({ email: 'maria@externa.com', password: 'externo123' })
    ).body.accessToken;

    tokenOperador = (
      await request(server).post('/api/auth/internal/login').send({ email: 'operador@org.com' })
    ).body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('login externo devuelve un accessToken', () => {
    expect(typeof tokenJuan).toBe('string');
    expect(typeof tokenOperador).toBe('string');
  });

  it('401 si no se envía token', async () => {
    await request(server).get('/api/tramites').expect(401);
  });

  // ── Flujo completo Externo→Interno ─────────────────────────────────────────
  it('flujo: crear → ingresar → tomar → observar → responder → aprobar + historial', async () => {
    const create = await request(server)
      .post('/api/tramites')
      .set('Authorization', `Bearer ${tokenJuan}`)
      .send({
        tipoTramiteId: IDS.tipoExterno,
        titulo: 'Alta proveedor E2E',
        descripcion: 'desc',
        origen: 'EXTERNO_INTERNO',
      })
      .expect(201);
    const id = create.body.id as string;

    await request(server)
      .post(`/api/tramites/${id}/ingresar`)
      .set('Authorization', `Bearer ${tokenJuan}`)
      .expect(204);
    await request(server)
      .post(`/api/tramites/${id}/tomar`)
      .set('Authorization', `Bearer ${tokenOperador}`)
      .expect(204);
    await request(server)
      .post(`/api/tramites/${id}/observar`)
      .set('Authorization', `Bearer ${tokenOperador}`)
      .send({ comentario: 'Falta CUIT' })
      .expect(204);
    await request(server)
      .post(`/api/tramites/${id}/responder-observacion`)
      .set('Authorization', `Bearer ${tokenJuan}`)
      .send({ comentario: 'Adjunto CUIT' })
      .expect(204);
    await request(server)
      .post(`/api/tramites/${id}/tomar`)
      .set('Authorization', `Bearer ${tokenOperador}`)
      .expect(204);
    await request(server)
      .post(`/api/tramites/${id}/aprobar`)
      .set('Authorization', `Bearer ${tokenOperador}`)
      .expect(204);

    const detail = await request(server)
      .get(`/api/tramites/${id}`)
      .set('Authorization', `Bearer ${tokenOperador}`)
      .expect(200);
    expect(detail.body.estado).toBe('APROBADO');

    const hist = await request(server)
      .get(`/api/tramites/${id}/historial`)
      .set('Authorization', `Bearer ${tokenJuan}`)
      .expect(200);
    const acciones = hist.body.map((m: { accion: string }) => m.accion);
    expect(acciones).toEqual(
      expect.arrayContaining([
        'CREAR',
        'INGRESAR',
        'TOMAR',
        'OBSERVAR',
        'RESPONDER_OBSERVACION',
        'APROBAR',
      ]),
    );
  });

  // ── Aislamiento entre externos ─────────────────────────────────────────────
  it('un externo no puede ver trámites de otro externo (403 y lista vacía)', async () => {
    const create = await request(server)
      .post('/api/tramites')
      .set('Authorization', `Bearer ${tokenJuan}`)
      .send({
        tipoTramiteId: IDS.tipoExterno,
        titulo: 'De Juan',
        descripcion: 'd',
        origen: 'EXTERNO_INTERNO',
      });
    const id = create.body.id as string;

    await request(server)
      .get(`/api/tramites/${id}`)
      .set('Authorization', `Bearer ${tokenMaria}`)
      .expect(403);

    const list = await request(server)
      .get('/api/tramites')
      .set('Authorization', `Bearer ${tokenMaria}`)
      .expect(200);
    expect(
      list.body.items.every((t: { usuarioExternoId: string }) => t.usuarioExternoId === IDS.maria),
    ).toBe(true);
  });

  // ── 403 en acción no permitida ─────────────────────────────────────────────
  it('un externo no puede aprobar (403)', async () => {
    const create = await request(server)
      .post('/api/tramites')
      .set('Authorization', `Bearer ${tokenJuan}`)
      .send({
        tipoTramiteId: IDS.tipoExterno,
        titulo: 'X',
        descripcion: 'd',
        origen: 'EXTERNO_INTERNO',
      });
    const id = create.body.id as string;
    await request(server)
      .post(`/api/tramites/${id}/aprobar`)
      .set('Authorization', `Bearer ${tokenJuan}`)
      .expect(403);
  });

  // ── 422 regla de negocio ───────────────────────────────────────────────────
  it('aprobar en BORRADOR devuelve 422', async () => {
    const create = await request(server)
      .post('/api/tramites')
      .set('Authorization', `Bearer ${tokenJuan}`)
      .send({
        tipoTramiteId: IDS.tipoExterno,
        titulo: 'X',
        descripcion: 'd',
        origen: 'EXTERNO_INTERNO',
      });
    const id = create.body.id as string;
    // operador intenta aprobar un BORRADOR (sin ingresar/tomar)
    await request(server)
      .post(`/api/tramites/${id}/aprobar`)
      .set('Authorization', `Bearer ${tokenOperador}`)
      .expect(422);
  });

  // ── Concurrencia al tomar ──────────────────────────────────────────────────
  it('dos "tomar" concurrentes: uno 204 y el otro 409', async () => {
    const create = await request(server)
      .post('/api/tramites')
      .set('Authorization', `Bearer ${tokenJuan}`)
      .send({
        tipoTramiteId: IDS.tipoExterno,
        titulo: 'Conc',
        descripcion: 'd',
        origen: 'EXTERNO_INTERNO',
      });
    const id = create.body.id as string;
    await request(server)
      .post(`/api/tramites/${id}/ingresar`)
      .set('Authorization', `Bearer ${tokenJuan}`)
      .expect(204);

    const [a, b] = await Promise.all([
      request(server)
        .post(`/api/tramites/${id}/tomar`)
        .set('Authorization', `Bearer ${tokenOperador}`),
      request(server)
        .post(`/api/tramites/${id}/tomar`)
        .set('Authorization', `Bearer ${tokenOperador}`),
    ]);
    const codes = [a.status, b.status].sort();
    expect(codes).toEqual([204, 409]);
  });
});
