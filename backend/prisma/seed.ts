/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// IDs fijos para que las credenciales del README sean estables entre reseeds.
// UUIDs v4 válidos (nibble de versión = 4, de variante = 8) y estables entre reseeds.
const AREA = {
  mesa: '11111111-1111-4111-8111-111111111111',
  legal: '22222222-2222-4222-8222-222222222222',
  compras: '33333333-3333-4333-8333-333333333333',
};
const INT = {
  admin: 'a0000000-0000-4000-8000-000000000001',
  mesa: 'a0000000-0000-4000-8000-000000000002',
  operador: 'a0000000-0000-4000-8000-000000000003',
  supervisor: 'a0000000-0000-4000-8000-000000000004',
  auditor: 'a0000000-0000-4000-8000-000000000005',
};
const EXT = {
  juan: 'e0000000-0000-4000-8000-000000000001',
  maria: 'e0000000-0000-4000-8000-000000000002',
  pedro: 'e0000000-0000-4000-8000-000000000003',
};
const TIPO = {
  altaProveedor: 'c0000000-0000-4000-8000-000000000001',
  solicitudDoc: 'c0000000-0000-4000-8000-000000000002',
  autorizacion: 'c0000000-0000-4000-8000-000000000003',
  revisionLegal: 'c0000000-0000-4000-8000-000000000004',
};

async function reset() {
  // Orden respetando FKs.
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

async function main() {
  await reset();

  // ── Áreas ──
  await prisma.area.createMany({
    data: [
      { id: AREA.mesa, nombre: 'Mesa de Entrada', codigo: 'MESA', activa: true },
      { id: AREA.legal, nombre: 'Legales', codigo: 'LEGAL', activa: true },
      { id: AREA.compras, nombre: 'Compras', codigo: 'COMPRAS', activa: true },
    ],
  });

  // ── Usuarios internos (emulan identidades Entra ID; azureObjectId = oid) ──
  await prisma.usuarioInterno.createMany({
    data: [
      {
        id: INT.admin,
        nombre: 'Ana Admin',
        email: 'admin@org.com',
        areaId: AREA.legal,
        rol: 'ADMIN',
        azureObjectId: 'oid-admin',
        activo: true,
      },
      {
        id: INT.mesa,
        nombre: 'Marta Mesa',
        email: 'mesa@org.com',
        areaId: AREA.mesa,
        rol: 'MESA_ENTRADA',
        azureObjectId: 'oid-mesa',
        activo: true,
      },
      {
        id: INT.operador,
        nombre: 'Oscar Operador',
        email: 'operador@org.com',
        areaId: AREA.legal,
        rol: 'OPERADOR',
        azureObjectId: 'oid-oper',
        activo: true,
      },
      {
        id: INT.supervisor,
        nombre: 'Sergio Supervisor',
        email: 'supervisor@org.com',
        areaId: AREA.legal,
        rol: 'SUPERVISOR',
        azureObjectId: 'oid-sup',
        activo: true,
      },
      {
        id: INT.auditor,
        nombre: 'Aldo Auditor',
        email: 'auditor@org.com',
        areaId: AREA.compras,
        rol: 'AUDITOR',
        azureObjectId: 'oid-aud',
        activo: true,
      },
    ],
  });

  // ── Usuarios externos (juan tiene password; estado ACTIVO para poder loguear) ──
  const passwordHash = await bcrypt.hash('externo123', 10);
  await prisma.usuarioExterno.createMany({
    data: [
      {
        id: EXT.juan,
        nombre: 'Juan Pérez',
        email: 'juan@empresa.com',
        documento: '30111222',
        organizacion: 'Proveedora SA',
        estado: 'ACTIVO',
        passwordHash,
      },
      {
        id: EXT.maria,
        nombre: 'María Gómez',
        email: 'maria@externa.com',
        documento: '27333444',
        organizacion: 'Consultora MG',
        estado: 'ACTIVO',
        passwordHash: null,
      },
      {
        id: EXT.pedro,
        nombre: 'Pedro Ruiz',
        email: 'pedro@externa.com',
        documento: '25555666',
        organizacion: null,
        estado: 'PENDIENTE_VERIFICACION',
        passwordHash: null,
      },
    ],
  });

  // ── Tipos de trámite ──
  await prisma.tipoTramite.createMany({
    data: [
      {
        id: TIPO.altaProveedor,
        codigo: 'ALTA_PROVEEDOR',
        nombre: 'Alta de Proveedor',
        descripcion: 'Solicitud de alta de proveedor (inicio externo).',
        activo: true,
        requiereExterno: false,
        permiteInicioExterno: true,
        slaHoras: 72,
        areaInicialId: AREA.mesa,
      },
      {
        id: TIPO.solicitudDoc,
        codigo: 'SOLICITUD_DOC',
        nombre: 'Solicitud de Documentación',
        descripcion: 'El área interna pide documentación a un externo.',
        activo: true,
        requiereExterno: true,
        permiteInicioExterno: false,
        slaHoras: 48,
        areaInicialId: AREA.compras,
      },
      {
        id: TIPO.autorizacion,
        codigo: 'AUTORIZACION',
        nombre: 'Pedido de Autorización',
        descripcion: 'Autorización entre áreas internas.',
        activo: true,
        requiereExterno: false,
        permiteInicioExterno: false,
        slaHoras: 24,
        areaInicialId: AREA.legal,
      },
      {
        id: TIPO.revisionLegal,
        codigo: 'REVISION_LEGAL',
        nombre: 'Revisión Legal',
        descripcion: 'Revisión legal de un documento.',
        activo: true,
        requiereExterno: false,
        permiteInicioExterno: false,
        slaHoras: 96,
        areaInicialId: AREA.legal,
      },
    ],
  });

  // ── Trámites + movimientos (10 con distintos estados) ──
  await seedTramites();

  console.log('✅ Seed completado.');
  console.log(
    '   Internos (login mock por email): admin@org.com / mesa@org.com / operador@org.com / supervisor@org.com / auditor@org.com',
  );
  console.log('   Externo con password: juan@empresa.com / externo123');
  console.log('   Externos passwordless (magic link): maria@externa.com');
}

interface Step {
  estadoNuevo: string;
  accion: string;
  usuarioTipo: 'INTERNO' | 'EXTERNO';
  usuarioId: string;
  areaNuevaId?: string | null;
  comentario?: string;
}

async function crearTramite(opts: {
  numero: string;
  tipoId: string;
  titulo: string;
  descripcion: string;
  origen: string;
  estadoFinal: string;
  prioridad: string;
  areaActualId: string | null;
  usuarioAsignadoId?: string | null;
  usuarioExternoId?: string | null;
  creadoPorTipo: 'INTERNO' | 'EXTERNO';
  creadoPorId: string;
  fechaCreacion: Date;
  fechaCierre?: Date | null;
  steps: Step[];
}) {
  const t = await prisma.tramite.create({
    data: {
      numero: opts.numero,
      tipoTramiteId: opts.tipoId,
      titulo: opts.titulo,
      descripcion: opts.descripcion,
      origen: opts.origen as never,
      estado: opts.estadoFinal as never,
      prioridad: opts.prioridad as never,
      areaActualId: opts.areaActualId,
      usuarioAsignadoId: opts.usuarioAsignadoId ?? null,
      usuarioExternoId: opts.usuarioExternoId ?? null,
      creadoPorTipo: opts.creadoPorTipo,
      creadoPorId: opts.creadoPorId,
      fechaCreacion: opts.fechaCreacion,
      fechaCierre: opts.fechaCierre ?? null,
      version: opts.steps.length,
    },
  });

  let prev: string | null = null;
  let fecha = new Date(opts.fechaCreacion);
  for (const s of opts.steps) {
    await prisma.movimientoTramite.create({
      data: {
        tramiteId: t.id,
        estadoAnterior: prev as never,
        estadoNuevo: s.estadoNuevo as never,
        areaNuevaId: s.areaNuevaId ?? opts.areaActualId,
        usuarioTipo: s.usuarioTipo,
        usuarioId: s.usuarioId,
        accion: s.accion as never,
        comentario: s.comentario ?? null,
        fecha: new Date(fecha),
      },
    });
    prev = s.estadoNuevo;
    fecha = new Date(fecha.getTime() + 3600 * 1000);
  }
  return t;
}

async function seedTramites() {
  const hace = (h: number) => new Date(Date.now() - h * 3600 * 1000);

  // 1. Externo→Interno completo (CERRADO/APROBADO)
  const t1 = await crearTramite({
    numero: 'TR-2026-00001',
    tipoId: TIPO.altaProveedor,
    titulo: 'Alta de proveedor — Proveedora SA',
    descripcion: 'Solicito el alta como proveedor de servicios.',
    origen: 'EXTERNO_INTERNO',
    estadoFinal: 'CERRADO',
    prioridad: 'MEDIA',
    areaActualId: AREA.mesa,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: EXT.juan,
    creadoPorTipo: 'EXTERNO',
    creadoPorId: EXT.juan,
    fechaCreacion: hace(120),
    fechaCierre: hace(20),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'EXTERNO', usuarioId: EXT.juan },
      { estadoNuevo: 'INGRESADO', accion: 'INGRESAR', usuarioTipo: 'EXTERNO', usuarioId: EXT.juan },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'TOMAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'OBSERVADO',
        accion: 'OBSERVAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
        comentario: 'Falta constancia de CUIT.',
      },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'RESPONDER_OBSERVACION',
        usuarioTipo: 'EXTERNO',
        usuarioId: EXT.juan,
        comentario: 'Adjunto CUIT.',
      },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'TOMAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'APROBADO',
        accion: 'APROBAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
        comentario: 'Documentación correcta.',
      },
      {
        estadoNuevo: 'CERRADO',
        accion: 'CERRAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
      },
    ],
  });

  await prisma.comentarioTramite.createMany({
    data: [
      {
        tramiteId: t1.id,
        mensaje: 'Revisar antecedentes del proveedor.',
        visibilidad: 'INTERNA',
        autorTipo: 'INTERNO',
        autorId: INT.operador,
        fecha: hace(100),
      },
      {
        tramiteId: t1.id,
        mensaje: 'Gracias, quedo a disposición.',
        visibilidad: 'EXTERNA',
        autorTipo: 'EXTERNO',
        autorId: EXT.juan,
        fecha: hace(90),
      },
      {
        tramiteId: t1.id,
        mensaje: 'Trámite aprobado.',
        visibilidad: 'TODOS',
        autorTipo: 'INTERNO',
        autorId: INT.operador,
        fecha: hace(25),
      },
    ],
  });
  await prisma.documentoTramite.create({
    data: {
      tramiteId: t1.id,
      nombreArchivo: 'cuit.pdf',
      mimeType: 'application/pdf',
      size: 10240,
      storageKey: 'seed-cuit.pdf',
      visibilidad: 'TODOS',
      subidoPorTipo: 'EXTERNO',
      subidoPorId: EXT.juan,
      fechaCarga: hace(95),
    },
  });

  // 2. Externo→Interno OBSERVADO
  await crearTramite({
    numero: 'TR-2026-00002',
    tipoId: TIPO.altaProveedor,
    titulo: 'Alta proveedor — Consultora MG',
    descripcion: 'Alta como consultora.',
    origen: 'EXTERNO_INTERNO',
    estadoFinal: 'OBSERVADO',
    prioridad: 'ALTA',
    areaActualId: AREA.mesa,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: EXT.maria,
    creadoPorTipo: 'EXTERNO',
    creadoPorId: EXT.maria,
    fechaCreacion: hace(50),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'EXTERNO', usuarioId: EXT.maria },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'INGRESAR',
        usuarioTipo: 'EXTERNO',
        usuarioId: EXT.maria,
      },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'TOMAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'OBSERVADO',
        accion: 'OBSERVAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
        comentario: 'Falta poder del firmante.',
      },
    ],
  });

  // 3. Interno→Interno EN_REVISION (derivado)
  await crearTramite({
    numero: 'TR-2026-00003',
    tipoId: TIPO.autorizacion,
    titulo: 'Autorización de compra de equipos',
    descripcion: 'Se solicita autorizar la compra.',
    origen: 'INTERNO_INTERNO',
    estadoFinal: 'EN_REVISION',
    prioridad: 'URGENTE',
    areaActualId: AREA.compras,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: null,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.supervisor,
    fechaCreacion: hace(80),
    steps: [
      {
        estadoNuevo: 'BORRADOR',
        accion: 'CREAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
        areaNuevaId: AREA.legal,
      },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'INGRESAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
        areaNuevaId: AREA.legal,
      },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'TOMAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
        areaNuevaId: AREA.legal,
      },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'DERIVAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
        areaNuevaId: AREA.compras,
        comentario: 'Deriva a Compras.',
      },
    ],
  });

  // 4. Interno→Externo ESPERANDO_EXTERNO
  await crearTramite({
    numero: 'TR-2026-00004',
    tipoId: TIPO.solicitudDoc,
    titulo: 'Solicitud de documentación a proveedor',
    descripcion: 'Necesitamos balance del último ejercicio.',
    origen: 'INTERNO_EXTERNO',
    estadoFinal: 'ESPERANDO_EXTERNO',
    prioridad: 'MEDIA',
    areaActualId: AREA.compras,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: EXT.juan,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.operador,
    fechaCreacion: hace(30),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'INTERNO', usuarioId: INT.operador },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'INGRESAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'ESPERANDO_EXTERNO',
        accion: 'SOLICITAR_INTERVENCION_EXTERNA',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
        comentario: 'Por favor adjuntar balance.',
      },
    ],
  });

  // 5. Interno→Externo ESPERANDO_INTERNO (el externo respondió)
  await crearTramite({
    numero: 'TR-2026-00005',
    tipoId: TIPO.solicitudDoc,
    titulo: 'Documentación impositiva',
    descripcion: 'Constancia de inscripción.',
    origen: 'INTERNO_EXTERNO',
    estadoFinal: 'ESPERANDO_INTERNO',
    prioridad: 'BAJA',
    areaActualId: AREA.compras,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: EXT.maria,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.operador,
    fechaCreacion: hace(40),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'INTERNO', usuarioId: INT.operador },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'INGRESAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'ESPERANDO_EXTERNO',
        accion: 'SOLICITAR_INTERVENCION_EXTERNA',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'ESPERANDO_INTERNO',
        accion: 'RESPONDER_INTERVENCION_EXTERNA',
        usuarioTipo: 'EXTERNO',
        usuarioId: EXT.maria,
        comentario: 'Adjunto la constancia.',
      },
    ],
  });

  // 6. Interno→Interno RECHAZADO
  await crearTramite({
    numero: 'TR-2026-00006',
    tipoId: TIPO.revisionLegal,
    titulo: 'Revisión de contrato marco',
    descripcion: 'Revisión legal del contrato.',
    origen: 'INTERNO_INTERNO',
    estadoFinal: 'RECHAZADO',
    prioridad: 'ALTA',
    areaActualId: AREA.legal,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: null,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.mesa,
    fechaCreacion: hace(60),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'INTERNO', usuarioId: INT.mesa },
      { estadoNuevo: 'INGRESADO', accion: 'INGRESAR', usuarioTipo: 'INTERNO', usuarioId: INT.mesa },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'TOMAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'RECHAZADO',
        accion: 'RECHAZAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
        comentario: 'Cláusulas incompatibles.',
      },
    ],
  });

  // 7. BORRADOR interno
  await crearTramite({
    numero: 'TR-2026-00007',
    tipoId: TIPO.autorizacion,
    titulo: 'Autorización de viáticos',
    descripcion: 'Viáticos viaje a sucursal.',
    origen: 'INTERNO_INTERNO',
    estadoFinal: 'BORRADOR',
    prioridad: 'BAJA',
    areaActualId: AREA.legal,
    usuarioExternoId: null,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.operador,
    fechaCreacion: hace(5),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'INTERNO', usuarioId: INT.operador },
    ],
  });

  // 8. INGRESADO externo (SLA por vencer)
  await crearTramite({
    numero: 'TR-2026-00008',
    tipoId: TIPO.altaProveedor,
    titulo: 'Alta proveedor — Pedro Ruiz',
    descripcion: 'Alta como proveedor unipersonal.',
    origen: 'EXTERNO_INTERNO',
    estadoFinal: 'INGRESADO',
    prioridad: 'MEDIA',
    areaActualId: AREA.mesa,
    usuarioExternoId: EXT.juan,
    creadoPorTipo: 'EXTERNO',
    creadoPorId: EXT.juan,
    fechaCreacion: hace(100),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'EXTERNO', usuarioId: EXT.juan },
      { estadoNuevo: 'INGRESADO', accion: 'INGRESAR', usuarioTipo: 'EXTERNO', usuarioId: EXT.juan },
    ],
  });

  // 9. APROBADO (sin cerrar)
  await crearTramite({
    numero: 'TR-2026-00009',
    tipoId: TIPO.revisionLegal,
    titulo: 'Revisión de NDA',
    descripcion: 'Acuerdo de confidencialidad.',
    origen: 'INTERNO_INTERNO',
    estadoFinal: 'APROBADO',
    prioridad: 'MEDIA',
    areaActualId: AREA.legal,
    usuarioAsignadoId: INT.operador,
    usuarioExternoId: null,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.supervisor,
    fechaCreacion: hace(70),
    steps: [
      {
        estadoNuevo: 'BORRADOR',
        accion: 'CREAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
      },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'INGRESAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.supervisor,
      },
      {
        estadoNuevo: 'EN_REVISION',
        accion: 'TOMAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'APROBADO',
        accion: 'APROBAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
    ],
  });

  // 10. CANCELADO
  await crearTramite({
    numero: 'TR-2026-00010',
    tipoId: TIPO.solicitudDoc,
    titulo: 'Solicitud anulada',
    descripcion: 'Pedido que se dio de baja.',
    origen: 'INTERNO_EXTERNO',
    estadoFinal: 'CANCELADO',
    prioridad: 'BAJA',
    areaActualId: AREA.compras,
    usuarioExternoId: EXT.maria,
    creadoPorTipo: 'INTERNO',
    creadoPorId: INT.operador,
    fechaCreacion: hace(48),
    steps: [
      { estadoNuevo: 'BORRADOR', accion: 'CREAR', usuarioTipo: 'INTERNO', usuarioId: INT.operador },
      {
        estadoNuevo: 'INGRESADO',
        accion: 'INGRESAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
      },
      {
        estadoNuevo: 'CANCELADO',
        accion: 'CANCELAR',
        usuarioTipo: 'INTERNO',
        usuarioId: INT.operador,
        comentario: 'Ya no es necesaria.',
      },
    ],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
