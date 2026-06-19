# BPM — Trámites de Oficina

Plataforma de gestión de trámites (Business Process Management) para una organización con
usuarios **internos** (empleados, emulando identidades de Azure Entra ID) y **externos**
(proveedores / ciudadanos). El sistema modela el ciclo de vida completo de un trámite con un
workflow explícito, auditoría inmutable de cada movimiento, control de concurrencia y dos
portales separados.

- **Backend:** NestJS 10 + Fastify + Prisma 5 + PostgreSQL, en **Clean Architecture + DDD**.
- **Frontend:** Next.js 15 (App Router) + React 19 + MUI 6 + Formik/Yup + Axios.
- **Documentación de soporte:** ver carpeta [`docs/`](./docs):
  [`API_CONTRACT.md`](./docs/API_CONTRACT.md),
  [`DECISION_LOG.md`](./docs/DECISION_LOG.md),
  [`PRODUCTION_NOTES.md`](./docs/PRODUCTION_NOTES.md),
  [`AWS_DEPLOYMENT.md`](./docs/AWS_DEPLOYMENT.md),
  [`PULL_REQUESTS.md`](./docs/PULL_REQUESTS.md).

---

## 1. Los 3 circuitos de trámite

El campo `origen` (`OrigenTramite`) determina quién inicia el trámite y contra quién interactúa.
Las reglas viven en el agregado `Tramite` (`backend/src/domain/entities/Tramite.ts`).

### Circuito A — Interno → Interno (`INTERNO_INTERNO`)

Un empleado inicia un trámite que se resuelve íntegramente entre áreas internas
(p. ej. _Pedido de Autorización_, _Revisión Legal_).

```
CREAR → INGRESAR → TOMAR → [DERIVAR a otra área] → (OBSERVAR ⇄ RESPONDER_OBSERVACION)
                                                  → APROBAR | RECHAZAR → CERRAR
```

- `DERIVAR` mueve el trámite a otra área y libera la asignación (`usuarioAsignadoId = null`),
  para que el área destino vuelva a tomarlo. Solo `SUPERVISOR`/`ADMIN`.

### Circuito B — Interno → Externo (`INTERNO_EXTERNO`)

Un área interna inicia un trámite que **requiere intervención de un usuario externo**
(p. ej. _Solicitud de Documentación_ a un proveedor). Debe vincularse a un `usuarioExternoId`.

```
CREAR → INGRESAR → SOLICITAR_INTERVENCION_EXTERNA  (→ ESPERANDO_EXTERNO)
        el externo responde: RESPONDER_INTERVENCION_EXTERNA  (→ ESPERANDO_INTERNO)
        un interno retoma: TOMAR → APROBAR | RECHAZAR → CERRAR
```

### Circuito C — Externo → Interno (`EXTERNO_INTERNO`)

Un usuario externo inicia el trámite (p. ej. _Alta de Proveedor_). Solo permitido si el
`TipoTramite` tiene `permiteInicioExterno = true`. El externo queda vinculado automáticamente.

```
CREAR (externo) → INGRESAR → TOMAR (interno) → (OBSERVAR ⇄ RESPONDER_OBSERVACION por el externo)
                                              → APROBAR | RECHAZAR → CERRAR
```

**Estados** (`EstadoTramite`):
`BORRADOR · INGRESADO · EN_REVISION · OBSERVADO · ESPERANDO_EXTERNO · ESPERANDO_INTERNO ·
APROBADO · RECHAZADO · CANCELADO · CERRADO`.
`CANCELAR` es posible desde cualquier estado no terminal/no final; `CERRAR` solo desde
`APROBADO/RECHAZADO/CANCELADO`. La tabla declarativa está en
`backend/src/domain/workflow/transitions.ts`.

---

## 2. Arquitectura (Clean Architecture + DDD)

Las dependencias apuntan **siempre hacia el dominio**. Las capas externas dependen de las
internas mediante puertos (interfaces); nunca al revés.

```
┌──────────────────────────────────────────────────────────────────────────┐
│                          PRESENTATION (HTTP)                               │
│  Controllers · DTOs (class-validator) · Guards (Internal/External/Any/     │
│  Roles) · DomainExceptionFilter · Presenters · Swagger                     │
│  src/presentation/http/**                                                  │
└───────────────────────────────┬──────────────────────────────────────────┘
                                 │ invoca casos de uso (DI)
┌───────────────────────────────▼──────────────────────────────────────────┐
│                          APPLICATION (use-cases)                           │
│  Un caso de uso por acción de workflow + auth + config + dashboard         │
│  Define PUERTOS: Clock · IdGenerator · PasswordHasher · TokenService ·     │
│  Mailer · Storage     src/application/**                                   │
└───────────────────────────────┬──────────────────────────────────────────┘
                                 │ orquesta el dominio
┌───────────────────────────────▼──────────────────────────────────────────┐
│                              DOMAIN (núcleo)                               │
│  Agregado raíz Tramite · Actor (VO) · AuthorizationPolicy · transitions ·  │
│  enums · errors · interfaces de Repositorios (puertos)                     │
│  src/domain/**   — sin dependencias de NestJS/Prisma/HTTP                   │
└───────────────────────────────▲──────────────────────────────────────────┘
                                 │ implementa puertos (adapters)
┌───────────────────────────────┴──────────────────────────────────────────┐
│                          INFRASTRUCTURE (adapters)                         │
│  PrismaService + *RepositoryPrisma · SystemClock · CryptoIdGenerator ·     │
│  BcryptPasswordHasher · JwtTokenService · AppMailer · LocalStorage         │
│  src/infrastructure/**                                                     │
└──────────────────────────────────────────────────────────────────────────┘
```

El wiring (puerto → adapter, token de repo → implementación Prisma) se resuelve en
`backend/src/app.module.ts` mediante providers con tokens (`Symbol`).

---

## 3. Cómo ejecutar con Docker (recomendado)

Requisitos: Docker + Docker Compose.

```bash
cp .env.example .env          # ajustar secretos si se desea
docker compose up -d --build
```

Esto levanta PostgreSQL, Mailpit (SMTP de desarrollo), ejecuta las migraciones + seed y arranca API y Web.

| Servicio          | URL                              |
| ----------------- | -------------------------------- |
| Frontend          | http://localhost:3000            |
| Backend           | http://localhost:3001/api        |
| Swagger           | http://localhost:3001/api/docs   |
| Health            | http://localhost:3001/api/health |
| Correos (Mailpit) | http://localhost:8025            |

> Las migraciones y el seed se aplican como paso de arranque del contenedor de la API
> (`prisma migrate deploy && npm run prisma:seed`). Si se prefiere control manual, ver §5/§6.

Para detener: `docker compose down` (agregar `-v` para borrar también el volumen de la DB).

---

## 4. Cómo ejecutar localmente sin Docker

Requisitos: Node.js >= 20 y una instancia de PostgreSQL accesible.

```bash
# 1. Dependencias (workspaces npm en la raíz)
npm install

# 2. Variables de entorno del backend
cp .env.example backend/.env
#    Editar DATABASE_URL para apuntar a tu Postgres local, p. ej.:
#    postgresql://bpm:bpm_password@localhost:5432/bpm_tramites?schema=public

# 3. Migraciones + seed (ver §5 y §6)
cd backend
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed

# 4. Arrancar la API (puerto 3001)
npm run start:dev

# 5. En otra terminal, el frontend (puerto 3000)
cd ../frontend
npm run dev
```

Atajos desde la raíz: `npm run dev:api` y `npm run dev:web`.

---

## 5. Migraciones (Prisma)

```bash
cd backend
# Producción / CI (aplica migraciones existentes, no genera nuevas):
npx prisma migrate deploy

# Desarrollo (crea/aplica una migración nueva a partir de cambios en schema.prisma):
npx prisma migrate dev --name <descripcion>

# Regenerar el cliente Prisma tras cambiar el schema:
npx prisma generate
```

Scripts equivalentes: `npm run prisma:migrate` (deploy) y `npm run prisma:migrate:dev`.

## 6. Seeds

```bash
cd backend
npm run prisma:seed
```

Carga 3 áreas (Mesa de Entrada, Legales, Compras), 5 usuarios internos, 3 externos,
4 tipos de trámite y 10 trámites en distintos estados, cada uno con su historial de
movimientos. El seed es idempotente: borra y recrea los datos en cada ejecución.

## 7. Tests

```bash
# Backend (Jest): tests de dominio, workflow y casos de uso
cd backend && npm test
#   Integración (Supertest, requiere DB):  npm run test:int
#   Cobertura:                              npm run test:cov

# Frontend (Vitest + Testing Library)
cd frontend && npm test
```

Desde la raíz, `npm test` ejecuta los tests de ambos workspaces.

---

## 8. Portales: interno vs externo

Son dos identidades separadas, con JWT y secretos distintos. El frontend expone dos áreas:

- **Portal interno** — empleados. Login _mock_ por email corporativo (emula el `id_token`
  validado de Entra ID). Da acceso a la bandeja de trámites, acciones de workflow según rol,
  dashboard y configuración (áreas / tipos de trámite, escritura solo `ADMIN`).
  Ruta típica del frontend: `/interno`.
- **Portal externo** — proveedores/ciudadanos. Acceso por **magic link** (passwordless) o
  por **password** como fallback. Solo ve sus propios trámites y puede responder
  observaciones e intervenciones. Ruta típica del frontend: `/externo`.

**UX:** Material UI con layouts diferenciados por portal, tablas paginadas con filtros,
timeline visual de movimientos, badges de estado/prioridad, snackbars y diálogos de
confirmación. Al crear un trámite Interno→Externo, el usuario externo se elige con un
**autocomplete con búsqueda dinámica** (por nombre, email o documento). Las transiciones de
pantalla y la aparición de tarjetas usan animaciones sutiles con **Animate.css**.

## 9. Credenciales de seed

**Usuarios internos** (login mock, _sin password_, `POST /api/auth/internal/login { email }`):

| Email                | Nombre            | Rol          | Área            |
| -------------------- | ----------------- | ------------ | --------------- |
| `admin@org.com`      | Ana Admin         | ADMIN        | Legales         |
| `mesa@org.com`       | Marta Mesa        | MESA_ENTRADA | Mesa de Entrada |
| `operador@org.com`   | Oscar Operador    | OPERADOR     | Legales         |
| `supervisor@org.com` | Sergio Supervisor | SUPERVISOR   | Legales         |
| `auditor@org.com`    | Aldo Auditor      | AUDITOR      | Compras         |

**Usuarios externos:**

| Email               | Acceso                    | Notas                              |
| ------------------- | ------------------------- | ---------------------------------- |
| `juan@empresa.com`  | password: `externo123`    | `POST /api/auth/external/login`    |
| `maria@externa.com` | passwordless (magic link) | sin password; se loguea por enlace |

> **Magic link en desarrollo (Mailpit):** los correos no se envían a destinatarios reales;
> el stack incluye **Mailpit**, una bandeja web en **http://localhost:8025** donde aparecen
> todos los mails (registro y login externo). Abrí el correo más reciente y hacé clic en el
> enlace para ingresar. El token es el parámetro `?token=` del enlace; la página
> `/externo/auth/magic` lo consume contra `POST /api/auth/external/magic/verify { token }`.
> Para envío real, configurar un proveedor SMTP (p. ej. Amazon SES o Resend) vía `SMTP_*`
> en el `.env` (ver `.env.example`).

---

## 10. Endpoints principales

Base URL `http://localhost:3001/api`. Detalle completo en [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md).

**Auth**

- `POST /auth/internal/login` · `GET /auth/internal/me`
- `POST /auth/external/register` · `POST /auth/external/login` ·
  `POST /auth/external/magic/verify` · `POST /auth/external/logout` · `GET /auth/me`

**Trámites** (bearer interno _o_ externo)

- `GET /tramites` (filtros + paginado) · `GET /tramites/:id` · `POST /tramites` ·
  `PUT /tramites/:id` (solo BORRADOR) · `DELETE /tramites/:id` (solo BORRADOR) ·
  `GET /tramites/:id/historial`
- Workflow (POST → 204): `/ingresar` · `/tomar` · `/asignar` · `/derivar` · `/observar` ·
  `/responder-observacion` · `/solicitar-intervencion-externa` ·
  `/responder-intervencion-externa` · `/aprobar` · `/rechazar` · `/cancelar` · `/cerrar`

**Comentarios / Documentos**

- `GET|POST /tramites/:id/comentarios` (los externos nunca ven `visibilidad=INTERNA`)
- `GET|POST /tramites/:id/documentos` · `GET /tramites/:id/documentos/:documentoId` (descarga) ·
  `DELETE /tramites/:id/documentos/:documentoId`

**Configuración** (bearer interno; escritura solo `ADMIN`)

- `GET|POST|PUT /areas` · `GET|POST|PUT /tipos-tramite`

**Usuarios externos** (bearer interno) — directorio para vincular un externo al crear un trámite Interno→Externo

- `GET /usuarios-externos?search=` (búsqueda dinámica por nombre/email/documento/organización; el portal interno lo usa como autocomplete)

**Dashboard / Health**

- `GET /dashboard` (métricas por estado/origen/área, SLA vencidos, promedio de resolución)
- `GET /health`

---

## 11. Supuestos funcionales

- **Identidad interna mockeada.** El login interno se hace por email sin password
  (`AUTH_INTERNAL_MODE=mock`), emulando el resultado de validar un `id_token` de Azure Entra
  ID. En producción (`AUTH_INTERNAL_MODE=azure`) este paso se reemplaza por validación del
  Bearer de Entra ID mapeando el claim `oid` al `azureObjectId` del usuario interno.
- **Un trámite, un externo.** Cada trámite se vincula a lo sumo a un usuario externo
  (`usuarioExternoId`). No se contempla intervención de múltiples externos sobre el mismo trámite.
- **Numeración.** El `numero` (`TR-AAAA-NNNNN`) se calcula por conteo anual; asume baja
  concurrencia de altas. En alta concurrencia debería usarse una secuencia de DB.
- **SLA en horas, calculado en JS.** El vencimiento se deriva de `fechaCreacion + slaHoras`
  y se evalúa al leer; no hay job que persista el estado de vencimiento.
- **Scope por área = área actual del trámite.** `OPERADOR`/`SUPERVISOR` ven y operan trámites
  cuyo `areaActualId` coincide con su área (o sin área); `ADMIN`/`MESA_ENTRADA`/`AUDITOR` ven todo.
  `AUDITOR` es de **solo lectura**.
- **Documentos en base64.** Las subidas viajan como `contentBase64` en el body (límite 15 MB);
  se persisten en disco local vía `LocalStorage`, sustituible por S3 sin tocar el dominio.
- **Edición solo en BORRADOR.** `titulo/descripcion/prioridad` solo se editan antes de ingresar.
