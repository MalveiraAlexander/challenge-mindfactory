# Pull Requests — BPM Trámites de Oficina

Simulación de los 4 Pull Requests en que se organizó el trabajo. Cada PR incluye qué se hizo,
por qué, cómo se probó y los trade-offs asumidos. Las descripciones reflejan el código real del
repositorio.

---

## PR #1 — Autenticación interna y externa

- **Título:** `feat(auth): identidades interna (mock Entra ID) y externa (magic link + password)`
- **Rama:** `feat/auth-internal-external`

### Qué se hizo

- Dos esquemas de identidad **separados**, con JWT y secretos distintos
  (`infrastructure/adapters/JwtTokenService.ts`): claim `typ: 'internal' | 'external'` y
  `JWT_INTERNAL_SECRET` / `JWT_EXTERNAL_SECRET`.
- **Login interno mock** que emula Entra ID: `LoginInternoMockUseCase` recibe el email
  corporativo y emite el JWT interno. Modo conmutable con `AUTH_INTERNAL_MODE` (mock/azure);
  los usuarios traen `azureObjectId` para el futuro mapeo por `oid`.
- **Auth externa real:** registro (`RegisterExternoUseCase`), **magic link**
  (`RequestMagicLinkUseCase` → `VerifyMagicLinkUseCase`) de un solo uso, con TTL y guardado
  **hasheado** (sha256) en `magic_tokens`, y **password fallback** con bcrypt
  (`LoginExternoPasswordUseCase`, `BcryptPasswordHasher`).
- **Guards:** `InternalAuthGuard`, `ExternalAuthGuard`, `AnyAuthGuard` (rutas compartidas) y
  `RolesGuard` + decorador `@Roles` (`presentation/http/auth/guards.ts`).
- Puertos `TokenService`, `PasswordHasher`, `Mailer`, `IdGenerator` en `application/ports`.
- Mailer de desarrollo (`AppMailer`) que loguea el enlace y escribe el correo en
  `backend/tmp/mail/`.

### Por qué

Internos y externos son poblaciones distintas con riesgos distintos. Aislar secretos y tipos de
token impide que un token de un dominio valide en el otro. El mock desacopla el desarrollo de la
dependencia con Entra ID sin cerrar la puerta a la integración real.

### Cómo se probó

- Tests unitarios de los casos de uso de auth (magic link inválido/expirado/reusado, bloqueo de
  usuario, password incorrecto) con `Clock`/`IdGenerator` mockeados.
- Verificación manual del flujo passwordless (`maria@externa.com`) leyendo el enlace de la
  consola/`tmp/mail` y posteando el token a `/auth/external/magic/verify`.
- Verificación de que un token externo es rechazado por `InternalAuthGuard` y viceversa.

### Trade-offs

- Login interno mock (no Entra ID real) por alcance; mitigado con `AUTH_INTERNAL_MODE`.
- Aún sin rate limiting en `/auth/*` (anotado en `PRODUCTION_NOTES.md`).

---

## PR #2 — Dominio del workflow (backend)

- **Título:** `feat(domain): agregado Tramite, workflow, autorización y persistencia`
- **Rama:** `feat/backend-workflow-domain`

### Qué se hizo

- **Agregado raíz `Tramite`** (`domain/entities/Tramite.ts`) con un método por acción de
  workflow (`ingresar`, `tomar`, `asignar`, `derivar`, `observar`, `responderObservacion`,
  `solicitarIntervencionExterna`, `responderIntervencionExterna`, `aprobar`, `rechazar`,
  `cancelar`, `cerrar`), cada uno validando transición legal + reglas + autorización y
  devolviendo un `MovimientoDescriptor` para auditoría.
- Tabla declarativa de transiciones (`domain/workflow/transitions.ts`), value object `Actor`,
  `AuthorizationPolicy` (scope por área, `AUDITOR` solo lectura), enums y errores de dominio.
- **Un caso de uso por acción** sobre `TransitionUseCase` (carga → autoriza → opera → persiste
  atómico con bloqueo optimista) + CRUD, comentarios, documentos, configuración y dashboard.
- **Persistencia Prisma** con repositorios como puertos del dominio: `createWithMovimiento` y
  `saveTransition` en `prisma.$transaction`; **concurrencia optimista** vía columna `version` +
  `updateMany` condicionado → 409 (`TramiteRepositoryPrisma`).
- Controllers, DTOs (`class-validator`), `DomainExceptionFilter` (422/403/404/409) y Swagger.
- Schema Prisma + seed con 10 trámites en distintos estados y su historial.

### Por qué

Las reglas del proceso son el corazón del sistema; encapsularlas en un agregado las hace
testeables y explícitas, fuera de controllers. Las transacciones + `version` garantizan
consistencia y previenen la doble-toma concurrente.

### Cómo se probó

- Tests de dominio del agregado: transiciones legales/ilegales por estado, reglas obligatorias
  (comentario en `observar`/`rechazar`, `no_cerrable`, `tramite_ya_tomado`), autorización por rol.
- Tests de casos de uso y de la traducción de errores a HTTP por `DomainExceptionFilter`.
- Test de concurrencia: dos `saveTransition` con la misma `expectedVersion` → uno persiste, el
  otro devuelve `false` (409).
- Smoke de los 3 circuitos vía Swagger/Supertest.

### Trade-offs

- Numeración por conteo anual (no secuencia); SLA calculado al leer; adjuntos en base64 a disco
  local. Todos documentados en `DECISION_LOG.md` y sustituibles por ser puertos.

---

## PR #3 — Portales frontend (interno y externo)

- **Título:** `feat(web): portales interno y externo (Next.js + MUI)`
- **Rama:** `feat/frontend-portals`

### Qué se hizo

- Frontend **Next.js 15 (App Router) + React 19 + MUI 6**, con cliente HTTP **Axios** y
  formularios **Formik + Yup** (`frontend/package.json`).
- **Portal interno** (`/interno`): login mock por email, bandeja de trámites con filtros y
  paginado, detalle con timeline (historial), acciones de workflow habilitadas según estado/rol,
  comentarios/documentos, dashboard y configuración (áreas/tipos; escritura solo `ADMIN`).
- **Portal externo** (`/externo`): acceso por magic link y por password, listado de los propios
  trámites, respuesta a observaciones/intervenciones, comentarios y adjuntos (sin ver
  `visibilidad=INTERNA`).
- Manejo de los dos tokens por separado y de los códigos de error del contrato
  (401/403/404/409/422), incluido el reintento ante 409 de concurrencia.

### Por qué

Las dos audiencias tienen necesidades y permisos distintos; separar portales simplifica la UX y
refuerza el aislamiento de identidades del backend. MUI + Formik aceleran un frontend consistente
y validado.

### Cómo se probó

- Tests de componentes con **Vitest + Testing Library** (`frontend/vitest.config.ts`).
- Pruebas manuales de los 3 circuitos contra la API real, validando que la UI solo ofrece las
  acciones legales para cada estado/rol y que un externo no ve contenido interno.

### Trade-offs

- La lógica de “acciones disponibles” se deriva en cliente a partir del estado/rol; la fuente de
  verdad sigue siendo el backend (la UI es una conveniencia, no la barrera de seguridad).

---

## PR #4 — Docker, tests y documentación

- **Título:** `chore(infra): docker compose, suite de tests y documentación`
- **Rama:** `feat/docker-tests-docs`

### Qué se hizo

- **Docker Compose** con servicios `db` (PostgreSQL), `api` y `web`; arranque que aplica
  `prisma migrate deploy` + seed y levanta la API en `:3001/api` y el frontend en `:3000`
  (variables en `.env.example`).
- **Suite de tests** integrada: backend con **Jest** (`npm test`, `test:int`, `test:cov`) y
  frontend con **Vitest** (`npm test`); ejecución conjunta desde la raíz (`npm test` por
  workspaces).
- **Tooling de repo:** workspaces npm, Prettier/ESLint, Husky + commitlint (Conventional Commits),
  `.editorconfig`.
- **Documentación:** `README.md` (overview, 3 circuitos, arquitectura, ejecución Docker/local,
  migraciones, seeds, tests, portales, credenciales, endpoints, supuestos) y `docs/`
  (`API_CONTRACT.md`, `DECISION_LOG.md`, `PRODUCTION_NOTES.md`, `AWS_DEPLOYMENT.md`, este archivo).

### Por qué

Un único `docker compose up -d --build` reproducible reduce la fricción de evaluación. La
documentación deja explícitas las decisiones, los supuestos y la operación.

### Cómo se probó

- Levantado limpio con `docker compose up -d --build`; verificación de `GET /api/health`,
  Swagger en `/api/docs` y login con credenciales de seed.
- `npm test` en ambos workspaces en verde antes del merge.

### Trade-offs

- El seed corre en el arranque del contenedor (cómodo para demo); en producción el seed se
  excluye y las migraciones se ejecutan como paso previo del pipeline (ver `AWS_DEPLOYMENT.md`).
