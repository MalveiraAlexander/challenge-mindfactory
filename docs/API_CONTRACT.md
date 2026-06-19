# API Contract — BPM Trámites

Base URL: `http://localhost:3001/api`. Swagger: `/api/docs`. Auth: `Authorization: Bearer <jwt>`.

Two separate identities, separate JWTs:

- **Internal** (mock Entra ID): `POST /auth/internal/login { email }` → `{ accessToken, usuario: { id, nombre, email, rol, areaId } }`. Profile: `GET /auth/internal/me`.
- **External** (magic link, password fallback): see below. Profile: `GET /auth/me`.

## Enums

- `Origen`: `INTERNO_INTERNO | INTERNO_EXTERNO | EXTERNO_INTERNO`
- `EstadoTramite`: `BORRADOR | INGRESADO | EN_REVISION | OBSERVADO | ESPERANDO_EXTERNO | ESPERANDO_INTERNO | APROBADO | RECHAZADO | CANCELADO | CERRADO`
- `Prioridad`: `BAJA | MEDIA | ALTA | URGENTE`
- `RolInterno`: `ADMIN | MESA_ENTRADA | OPERADOR | SUPERVISOR | AUDITOR`
- `EstadoExterno`: `PENDIENTE_VERIFICACION | ACTIVO | BLOQUEADO`
- `Visibilidad`: `INTERNA | EXTERNA | TODOS`
- `Accion`: CREAR, INGRESAR, TOMAR, ASIGNAR, DERIVAR, OBSERVAR, RESPONDER_OBSERVACION, SOLICITAR_INTERVENCION_EXTERNA, RESPONDER_INTERVENCION_EXTERNA, APROBAR, RECHAZAR, CANCELAR, CERRAR

## Auth endpoints

- `POST /auth/external/register` `{ nombre, email, documento, organizacion?, password? }` → `{ id }` (sends magic link email).
- `POST /auth/external/login` `{ email, password? }` → if password: `{ accessToken, usuario }`; else `{ magicLinkSent: true }` (magic link emailed).
- `POST /auth/external/magic/verify` `{ token }` → `{ accessToken, usuario: { id, nombre, email, estado } }`.
- `POST /auth/external/logout` → 204.
- `GET /auth/me` (external bearer) → external profile.
- `POST /auth/internal/login` `{ email }` → `{ accessToken, usuario }`.
- `GET /auth/internal/me` (internal bearer) → internal profile.

Dev magic link: backend logs the link and writes `backend/tmp/mail/*.html`. The token is the `?token=` query param; submit it to `/auth/external/magic/verify`.

## Trámites (bearer: internal OR external)

- `GET /tramites?estado&origen&prioridad&areaActualId&texto&desde&hasta&page&pageSize` → `{ items: Tramite[], total, page, pageSize }`.
- `GET /tramites/:id` → `Tramite`.
- `POST /tramites` `{ tipoTramiteId, titulo, descripcion, origen, prioridad?, areaDestinoId?, usuarioExternoId? }` → `{ id }`.
- `PUT /tramites/:id` `{ titulo?, descripcion?, prioridad? }` → 204 (solo BORRADOR).
- `DELETE /tramites/:id` → 204 (solo BORRADOR).
- `GET /tramites/:id/historial` → `Movimiento[]` (timeline).

### Workflow actions (POST, body `{ comentario? }` unless noted) → 204

`/ingresar` · `/tomar` · `/asignar {usuarioAsignadoId, comentario?}` · `/derivar {areaDestinoId, comentario?}` · `/observar {comentario}` (req) · `/responder-observacion {comentario}` (req) · `/solicitar-intervencion-externa` · `/responder-intervencion-externa` · `/aprobar` · `/rechazar {comentario}` (req) · `/cancelar` · `/cerrar`

`Tramite` JSON: `{ id, numero, tipoTramiteId, tipoTramiteNombre, titulo, descripcion, origen, estado, prioridad, areaActualId, areaActualNombre, usuarioAsignadoId, usuarioAsignadoNombre, usuarioExternoId, usuarioExternoNombre, creadoPorTipo, slaHoras, slaVencido, fechaCreacion, fechaActualizacion, fechaCierre, version }`

`Movimiento` JSON: `{ id, tramiteId, estadoAnterior, estadoNuevo, areaAnteriorNombre, areaNuevaNombre, usuarioTipo, usuarioId, accion, comentario, fecha }`

## Comentarios / Documentos (bearer: internal OR external)

- `GET /tramites/:id/comentarios` → `Comentario[]` (externals never see `INTERNA`).
- `POST /tramites/:id/comentarios` `{ mensaje, visibilidad? }` → `Comentario`.
- `GET /tramites/:id/documentos` → `Documento[]`.
- `POST /tramites/:id/documentos` `{ nombreArchivo, mimeType, contentBase64, visibilidad? }` → `Documento`.
- `GET /tramites/:id/documentos/:documentoId` → file download.
- `DELETE /tramites/:id/documentos/:documentoId` → 204.

## Config (internal bearer; writes require ADMIN)

- `GET /areas` · `POST /areas {nombre,codigo,activa?}` · `PUT /areas/:id`
- `GET /tipos-tramite` · `POST /tipos-tramite {codigo,nombre,descripcion?,activo?,requiereExterno?,permiteInicioExterno?,slaHoras,areaInicialId?}` · `PUT /tipos-tramite/:id`

`TipoTramite` JSON: `{ id, codigo, nombre, descripcion, activo, requiereExterno, permiteInicioExterno, slaHoras, areaInicialId }`. `Area`: `{ id, nombre, codigo, activa }`.

## Usuarios externos — directorio (internal bearer)

- `GET /usuarios-externos?search=&limit=` → `ExternalUser[]` para vincular un externo al crear un trámite Interno→Externo (búsqueda dinámica por nombre/email/documento/organización). Solo identidad interna.

`ExternalUser` JSON: `{ id, nombre, email, documento, organizacion, estado, fechaAlta }`.

## Dashboard (internal bearer)

- `GET /dashboard` → `{ porEstado: {EST: n}, porOrigen: {ORIG: n}, vencidosPorSla, promedioResolucionHoras, porArea: [{areaId, areaNombre, cantidad}], ultimosMovimientos: Movimiento[] }`

## Health

- `GET /api/health` → `{ status, db, timestamp }`.

## Errors

JSON `{ statusCode, code, message, details?, timestamp }`. Codes: **401** no autenticado · **403** no autorizado · **404** inexistente · **409** conflicto de concurrencia · **422** violación de regla de negocio/validación.

## Seed credentials

- Internos (login por email, sin password): `admin@org.com`, `mesa@org.com`, `operador@org.com`, `supervisor@org.com`, `auditor@org.com`.
- Externo con password: `juan@empresa.com` / `externo123`. Externo passwordless: `maria@externa.com`.
