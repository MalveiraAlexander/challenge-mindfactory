# Decision Log — BPM Trámites de Oficina

Registro de las decisiones de diseño del backend, con referencias al código real.
El objetivo del diseño es **aislar las reglas de negocio del trámite** del framework, la base
de datos y el transporte HTTP, de modo que el workflow sea testeable y evolucionable sin
acoplamiento a NestJS ni a Prisma.

---

## 1. Diseño del dominio

El núcleo del problema es un **proceso de negocio con estados y transiciones legales**. Se
modeló como una máquina de estados encapsulada en un agregado, no como un CRUD de estados:
cada acción de workflow es un método del agregado que (1) valida que la transición es legal
desde el estado actual, (2) valida reglas de negocio y autorización propias del dominio,
(3) muta el agregado y (4) devuelve un `MovimientoDescriptor` para que el caso de uso lo
audite. Ver `backend/src/domain/entities/Tramite.ts`.

El dominio (`backend/src/domain/**`) **no importa NestJS, Prisma ni Fastify**. Sus enums
(`domain/shared/enums.ts`) son la fuente de verdad y coinciden string-a-string con los enums
de Prisma para que el mapper de infraestructura sea una conversión directa sin acoplar el dominio.

### Aggregates

- **`Tramite` (aggregate root).** Es la frontera de consistencia del proceso. Todas las
  invariantes del workflow —qué transición es legal, quién puede ejecutarla, qué campos
  cambian— se concentran aquí, fuera de los controllers. Razones para elegirlo como raíz:
  - Es la unidad transaccional natural: una transición cambia estado + área + asignación
    y genera un movimiento, todo o nada.
  - Es el punto donde se aplica el control de concurrencia (`version`).
  - Los movimientos, comentarios y documentos solo existen en el contexto de un trámite.
    El constructor es privado; se crea con `Tramite.crear(...)` (estado inicial `BORRADOR` +
    movimiento `CREAR`) o se rehidrata con `Tramite.fromPersistence(...)`. La identidad del
    actor entra como value object `Actor` (`domain/value-objects/Actor.ts`), que conoce tipo,
    rol y área pero **no** sabe de JWT ni de HTTP.

- **`MovimientoTramite` (auditoría).** Cada transición persiste un movimiento inmutable con
  estado anterior/nuevo, área anterior/nueva, actor, acción y comentario
  (`prisma/schema.prisma`, modelo `MovimientoTramite`). Es el **audit trail** del trámite y la
  fuente del historial/timeline (`GET /tramites/:id/historial`) y de las métricas del dashboard.
  Nunca se actualiza ni se borra (solo en cascada al borrar el trámite). El agregado no lo
  persiste por sí mismo: produce un `MovimientoDescriptor`
  (`domain/entities/MovimientoDescriptor.ts`) y el repositorio lo escribe atómicamente junto
  con el cambio de estado.

---

## 2. Casos de uso explícitos (un caso de uso por acción)

La capa de aplicación (`backend/src/application/use-cases/**`) expone **un caso de uso por
acción**, en lugar de un servicio monolítico. Esto hace explícitas las operaciones del sistema
y mantiene cada clase pequeña y testeable.

**Workflow de trámites** (`application/use-cases/tramites/`):
`IngresarTramiteUseCase`, `TomarTramiteUseCase`, `AsignarTramiteUseCase`,
`DerivarTramiteUseCase`, `ObservarTramiteUseCase`, `ResponderObservacionUseCase`,
`SolicitarIntervencionExternaUseCase`, `ResponderIntervencionExternaUseCase`,
`AprobarTramiteUseCase`, `RechazarTramiteUseCase`, `CancelarTramiteUseCase`,
`CerrarTramiteUseCase`. Todos heredan de **`TransitionUseCase`**
(`application/use-cases/tramites/TransitionUseCase.ts`), que encapsula el patrón común:
`cargar agregado → autorizar (AuthorizationPolicy) → ejecutar operación de dominio →
persistir atómicamente con bloqueo optimista`. Cada subclase solo aporta la llamada al método
de dominio correspondiente.

**CRUD / lectura:** `CreateTramiteUseCase`, `GetTramiteUseCase`, `ListTramitesUseCase`,
`UpdateTramiteUseCase`, `DeleteTramiteUseCase`, `GetHistorialUseCase`.

**Auth:** `RegisterExternoUseCase`, `RequestMagicLinkUseCase`, `VerifyMagicLinkUseCase`,
`LoginExternoPasswordUseCase`, `GetExternoMeUseCase`, `LoginInternoMockUseCase`,
`GetInternoMeUseCase`.

**Contenido / config / dashboard:** `AddComentarioUseCase`, `ListComentariosUseCase`,
`AddDocumentoUseCase`, `ListDocumentosUseCase`, `DownloadDocumentoUseCase`,
`DeleteDocumentoUseCase`, `Area*UseCases`, `TipoTramite*UseCases`, `GetDashboardUseCase`.

Todos se registran en `backend/src/app.module.ts`.

---

## 3. Separación Clean Architecture / DDD

Cuatro capas con la regla de dependencia apuntando al dominio:

- **`domain/`** — agregados, value objects, política de autorización, tabla de transiciones,
  enums, errores y **las interfaces de repositorio** (`domain/repositories/`). No depende de nada
  externo.
- **`application/`** — casos de uso y la definición de los **puertos**
  (`application/ports/index.ts`).
- **`infrastructure/`** — implementaciones Prisma de los repositorios y los **adapters** de los
  puertos.
- **`presentation/`** — controllers HTTP, DTOs, guards, filtro de excepciones, presenters, Swagger.

### Repositorios como puertos, desacoplados de Prisma

Las interfaces de repositorio se declaran en el **dominio** (p. ej.
`domain/repositories/TramiteRepository.ts`) y se exportan junto con su token de inyección
(`TRAMITE_REPOSITORY`, etc.). Las implementaciones concretas viven en
`infrastructure/prisma/repositories/*RepositoryPrisma.ts` y se enlazan en `app.module.ts`:

```ts
{ provide: TRAMITE_REPOSITORY, useClass: TramiteRepositoryPrisma }
```

El dominio y la aplicación dependen de la **interfaz**, nunca de Prisma. Cambiar de ORM o de
motor de base de datos no requiere tocar el dominio. El mapeo entre filas Prisma y agregados se
aísla en `infrastructure/prisma/mappers.ts`.

### Puertos para servicios técnicos

`application/ports/index.ts` define interfaces para todo lo que el dominio/aplicación necesita
del mundo exterior, con su adapter en `infrastructure/adapters/`:

| Puerto           | Para qué                                  | Adapter                |
| ---------------- | ----------------------------------------- | ---------------------- |
| `Clock`          | hora actual (SLA, expiraciones) testeable | `SystemClock`          |
| `IdGenerator`    | UUID, token aleatorio, hash sha256        | `CryptoIdGenerator`    |
| `PasswordHasher` | hash/compare de passwords                 | `BcryptPasswordHasher` |
| `TokenService`   | firmar/verificar JWT internos y externos  | `JwtTokenService`      |
| `Mailer`         | enviar correo (magic link)                | `AppMailer`            |
| `Storage`        | guardar/leer/borrar adjuntos              | `LocalStorage`         |

Inyectar `Clock` e `IdGenerator` permite testear reglas de tiempo y generación de tokens de
forma determinística.

---

## 4. Autenticación: interna vs externa

Dos identidades completamente separadas, con **JWT y secretos distintos**
(`infrastructure/adapters/JwtTokenService.ts`):

- **Interna (mock de Entra ID).** `LoginInternoMockUseCase` recibe el email corporativo
  —que representa el claim `preferred_username` de un `id_token` ya validado— y, si el usuario
  interno está activo, emite el JWT interno del backend. El modo se controla con
  `AUTH_INTERNAL_MODE` (`mock` por defecto). En `AUTH_INTERNAL_MODE=azure`, el login mock se
  reemplaza por la validación del Bearer real de Entra ID en el guard, mapeando `oid` →
  `azureObjectId` del usuario interno; el resto del sistema (claims internos, sesión) no cambia.
  Los usuarios de seed ya traen `azureObjectId` (`oid-admin`, etc.) para esa transición.
  El token interno lleva `typ: 'internal'` y se firma con `JWT_INTERNAL_SECRET`.

- **Externa (magic link + password fallback).** Flujo real, no mock:
  - **Magic link** (`RequestMagicLinkUseCase` → `VerifyMagicLinkUseCase`): se genera un token
    aleatorio, se envía por correo el enlace y **solo se guarda su hash sha256** en la tabla
    `magic_tokens`. Al verificar, es de **un solo uso** (`consumedAt`), tiene TTL
    (`MAGIC_LINK_EXPIRES_IN`, 15 min) y, si el usuario estaba `PENDIENTE_VERIFICACION`, lo activa.
  - **Password fallback** (`LoginExternoPasswordUseCase`): bcrypt contra `passwordHash`.
    El token externo lleva `typ: 'external'` y se firma con `JWT_EXTERNAL_SECRET`.

Como cada tipo usa **su propio secreto y su propio claim `typ`**, un token externo jamás valida
como interno ni viceversa (`verifyInternal`/`verifyExternal` rechazan el `typ` cruzado).

### Guards

`presentation/http/auth/guards.ts`:

- **`InternalAuthGuard`** — exige JWT interno válido. Protege configuración y dashboard.
- **`ExternalAuthGuard`** — exige JWT externo válido. Un token interno no sirve aquí.
- **`AnyAuthGuard`** — acepta cualquiera de las dos identidades para las rutas compartidas de
  trámites/comentarios/documentos; intenta `verifyInternal` y, si falla, `verifyExternal`. El
  dominio decide después qué puede hacer cada actor.
- **`RolesGuard`** — restringe rutas internas a ciertos roles vía decorador `@Roles(...)`.

---

## 5. Autorización

La autorización de **dominio** (más allá de la legalidad de la transición) se centraliza en
`domain/services/AuthorizationPolicy.ts` para no duplicar reglas en cada caso de uso:

- **Externo:** solo trámites en los que participa (`tramite.usuarioExternoId === actor.id`).
- **`OPERADOR` / `SUPERVISOR`:** scope por área (área actual del trámite == área del actor, o
  trámite sin área).
- **`ADMIN` / `MESA_ENTRADA` / `AUDITOR`:** ven todas las áreas.
- **`AUDITOR`:** **solo lectura** — `assertPuedeOperar` lo rechaza explícitamente.

`TransitionUseCase` llama a `AuthorizationPolicy.assertPuedeOperar(actor, tramite)` antes de
ejecutar cualquier acción; las lecturas usan `assertPuedeVer`. La autorización **por rol HTTP**
(p. ej. escritura de configuración solo `ADMIN`) se aplica además en la capa de presentación con
`RolesGuard` + `@Roles(RolInterno.ADMIN)` (`presentation/http/controllers/config.controller.ts`).
Reglas de autorización _intrínsecas a la acción_ (p. ej. solo `SUPERVISOR`/`ADMIN` pueden
`ASIGNAR`/`DERIVAR`, solo el externo puede `RESPONDER_INTERVENCION_EXTERNA`) viven en el propio
agregado `Tramite`.

---

## 6. Validaciones

Dos niveles:

- **De entrada (HTTP):** DTOs con `class-validator` y `ValidationPipe` global con
  `whitelist: true` + `forbidNonWhitelisted: true` (`backend/src/main.ts`). Descarta props no
  declaradas y rechaza payloads con campos extra (400). DTOs en `presentation/http/dto/`.
- **De negocio (dominio):** el agregado lanza `BusinessRuleViolationError` (con un `rule`
  legible, p. ej. `tramite_ya_tomado`, `comentario_requerido`, `no_cerrable`) ante violaciones
  de regla. `DomainExceptionFilter` (`presentation/http/filters/`) traduce estos errores a
  **HTTP 422**, `AuthorizationError → 403`, `NotFoundError → 404`, `ConflictError → 409`, y
  cualquier error no controlado a 500 (logueado). El formato de error es estable:
  `{ statusCode, code, message, details?, timestamp }`.

---

## 7. Transacciones

Las operaciones que tocan más de una tabla se ejecutan dentro de `prisma.$transaction`
(`infrastructure/prisma/repositories/TramiteRepositoryPrisma.ts`):

- **`createWithMovimiento`** — crea el trámite y su movimiento `CREAR` en una sola transacción.
- **`saveTransition`** — actualiza el trámite y escribe el movimiento de la transición de forma
  atómica.

Así nunca queda un trámite sin su movimiento de auditoría ni un movimiento huérfano.

---

## 8. Concurrencia (bloqueo optimista)

El modelo `Tramite` tiene una columna `version` (`prisma/schema.prisma`). `TransitionUseCase`
captura `expectedVersion` al cargar el agregado y `saveTransition` aplica un **`updateMany`
condicionado** por `where: { id, version: expectedVersion }` con `version: { increment: 1 }`:

```ts
const updated = await tx.tramite.updateMany({
  where: { id: s.id, version: expectedVersion },
  data: { /* ...estado, area, asignacion... */ version: { increment: 1 } },
});
if (updated.count === 0) return false; // otro usuario avanzó la versión
```

Si otra transacción ya avanzó la versión, `updateMany` afecta 0 filas y el caso de uso traduce
el resultado a **HTTP 409**. Esto previene, por ejemplo, que dos operadores hagan `TOMAR` el
mismo trámite simultáneamente (además de la regla de dominio `tramite_ya_tomado`).

---

## 9. Trade-offs asumidos

- **Auth interna mock vs Entra ID real.** Para el alcance del challenge se emula la identidad
  interna con un login por email. El diseño deja el camino preparado (`AUTH_INTERNAL_MODE`,
  `azureObjectId`, claims internos) para enchufar MSAL/validación de Entra ID sin reescribir el
  resto.
- **Adjuntos en base64 + disco local vs multipart/S3.** Subir como `contentBase64` simplifica el
  cliente y el contrato, a costa de ~33 % de overhead y de un límite de body (15 MB). `Storage`
  es un puerto: migrar a S3/MinIO o a multipart no toca el dominio.
- **SLA calculado en JS al leer vs persistido/por job.** `slaVencido` se deriva de
  `fechaCreacion + slaHoras` en la lectura. Simple y siempre consistente, pero no dispara
  alertas proactivas ni permite ordenar/filtrar eficientemente por “vencido” en la DB.
- **Numeración por conteo anual vs secuencia.** `nextNumero` cuenta trámites del año; bajo alta
  concurrencia podría colisionar. Una secuencia de Postgres sería más robusta.
- **Mailer de desarrollo vs SMTP real.** Por defecto escribe el correo a `backend/tmp/mail/` y
  loguea el enlace; con `MAIL_TRANSPORT=smtp` usa nodemailer real.
- **Una transición = un caso de uso.** Más clases, pero cada acción del workflow queda explícita,
  aislada y trivial de testear; el código repetido se factoriza en `TransitionUseCase`.
