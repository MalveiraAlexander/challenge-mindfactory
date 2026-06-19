# Production Notes — BPM Trámites de Oficina

Guía operativa para validar, observar y operar el sistema en producción. Referencias al código
real del backend (`backend/src/**`).

---

## 1. Validación en producción

### Healthcheck

`GET /api/health` (`presentation/http/controllers/health.controller.ts`) devuelve
`{ status, db, timestamp }` y ejecuta `SELECT 1` contra Postgres. Devuelve `status: ok` si la DB
responde, `degraded` si no. Usarlo como **liveness/readiness probe** del balanceador y del
orquestador (ECS/Kubernetes).

### Smoke tests por circuito (post-deploy)

Validar los 3 circuitos end-to-end con las credenciales de seed (o equivalentes de un entorno
de staging):

1. **Salud + auth interna.** `GET /api/health` → 200; `POST /api/auth/internal/login`
   con `mesa@org.com` → `accessToken`.
2. **Externo → Interno.** Login externo (`juan@empresa.com`/`externo123`) → `POST /tramites`
   `origen=EXTERNO_INTERNO` → `/ingresar` → con operador `/tomar` → `/aprobar` → `/cerrar`.
3. **Interno → Externo.** Operador crea `origen=INTERNO_EXTERNO` vinculando un externo →
   `/ingresar` → `/solicitar-intervencion-externa` → el externo `/responder-intervencion-externa`
   → operador `/tomar` → `/aprobar`.
4. **Interno → Interno.** Supervisor crea `origen=INTERNO_INTERNO` → `/ingresar` → `/tomar` →
   `/derivar` a otra área → `/aprobar` → `/cerrar`.
5. **Concurrencia.** Dos `/tomar` simultáneos sobre el mismo trámite: uno 204, otro **409**.
6. **Autorización.** Un externo intenta `GET /tramites/:id` de un trámite ajeno → **403/404**;
   `AUDITOR` intenta `/aprobar` → **403**.

---

## 2. Métricas relevantes

El endpoint `GET /api/dashboard` (`GetDashboardUseCase`) ya expone varias de estas a nivel de
negocio; para observabilidad operativa conviene exportarlas a un sistema de métricas:

- **Trámites por estado** (`porEstado`) — backlog y cuellos de botella (p. ej. acumulación en
  `ESPERANDO_EXTERNO`).
- **Trámites por origen** (`porOrigen`) — distribución de los 3 circuitos.
- **SLA vencidos** (`vencidosPorSla`) — derivado de `fechaCreacion + slaHoras`.
- **Tiempo de resolución** (`promedioResolucionHoras`) — desde creación hasta cierre.
- **Throughput por área** (`porArea`) — carga de trabajo por área.
- **Tasa de transiciones / acciones** — a partir de `movimientos_tramite` (acciones por minuto).
- **Métricas técnicas:** latencia p50/p95/p99 por endpoint, tasa de 4xx/5xx, **fallos de
  autenticación** (logins internos inválidos, magic links inválidos/expirados, 401/403),
  conexiones a la DB, uso del pool de Prisma.

---

## 3. Logs relevantes

- **Logs estructurados** del backend (NestJS `Logger`). En producción conviene salida JSON a
  stdout para que el agregador (CloudWatch/ELK) los parsee. Incluir `requestId`/`traceId`.
- **Audit trail de negocio:** la tabla `movimientos_tramite` es el registro inmutable de quién
  hizo qué y cuándo sobre cada trámite (estado anterior/nuevo, área, actor, acción, comentario).
  Es la fuente primaria para auditoría y forense de negocio.
- **Excepciones:** `DomainExceptionFilter` loguea con nivel `error` todo lo que resuelve como
  **5xx** (con stack). Los 4xx (422/403/404/409) son esperables y no deberían generar ruido de
  error.
- **Auth/mailer:** `AppMailer` loguea el envío del magic link (en dev, también el enlace). En
  producción **no loguear tokens ni enlaces completos**.
- **Arranque:** `main.ts` loguea el puerto y la URL de la API/Swagger.

---

## 4. Alertas mínimas

- **DB caída** — `GET /api/health` con `db: down` o probe fallando N veces seguidas (crítico).
- **Tasa de 5xx** — porcentaje de respuestas 5xx por encima de un umbral (p. ej. > 1 % en 5 min).
- **Pico de SLA vencidos** — incremento anómalo de `vencidosPorSla` (proceso atascado).
- **Pico de fallos de login / magic link** — incremento de 401/403 o de magic links
  inválidos/expirados (posible ataque de fuerza bruta o credential stuffing).
- **Latencia p95/p99** por encima de umbral.
- **Saturación de recursos** — CPU/memoria del servicio, agotamiento del pool de conexiones.

---

## 5. Rollback

- **Migraciones versionadas (Prisma).** Cada cambio de schema es una migración aplicada con
  `prisma migrate deploy`. Mantener cada release atada a un set de migraciones conocido.
- **Despliegue azul/verde o imagen previa.** Mantener la imagen/revisión anterior lista para
  re-apuntar el tráfico de inmediato (en ECS, volver a la _task definition_ anterior).
- **Migraciones bloqueadas/parciales.** Usar `prisma migrate resolve` para marcar una migración
  como aplicada/revertida si quedó en estado inconsistente. **Caveat:** las migraciones de datos
  destructivas no se revierten automáticamente; preferir migraciones _expand/contract_
  (compatibles hacia atrás) para que el rollback de la app no requiera rollback de la DB.
- **Compatibilidad app↔DB.** Desplegar primero cambios de schema aditivos, luego la app; así un
  rollback de la app sigue siendo compatible con la DB nueva.

---

## 6. Monitoreo

- **CloudWatch** (si se despliega en AWS): logs de los contenedores, métricas de ECS/RDS/ALB,
  alarmas sobre 5xx y health. Ver [`AWS_DEPLOYMENT.md`](./AWS_DEPLOYMENT.md).
- **OpenTelemetry** (recomendado, portable): instrumentar HTTP y Prisma para trazas y métricas,
  exportando a CloudWatch/Tempo/Jaeger/Prometheus + Grafana. El `Clock` inyectable y los
  movimientos facilitan derivar métricas de negocio.
- **Dashboards sugeridos:** uno de negocio (trámites por estado/área, SLA, resolución) y uno
  técnico (latencia, error rate, DB).

---

## 7. Seguridad

- **JWT con secretos separados** para identidad interna y externa (`JWT_INTERNAL_SECRET`,
  `JWT_EXTERNAL_SECRET`) más un claim `typ` que impide usar un token de un dominio en el otro
  (`JwtTokenService`). Expiraciones acotadas (interno 8 h, externo 2 h).
- **Passwords con bcrypt** (`BcryptPasswordHasher`); nunca en claro.
- **Magic link** de **un solo uso**, con **TTL** (15 min) y **almacenado hasheado** (sha256) en
  `magic_tokens` — el token en claro nunca toca la DB (`VerifyMagicLinkUseCase`,
  `RequestMagicLinkUseCase`).
- **RBAC** en dos niveles: `RolesGuard` por endpoint y `AuthorizationPolicy` por dominio
  (scope por área, `AUDITOR` solo lectura).
- **Visibilidad de comentarios/documentos:** los externos **nunca** ven contenido con
  `visibilidad=INTERNA`; se filtra en los casos de uso de listado.
- **CORS** restringido por `CORS_ORIGIN` (`main.ts`); en producción listar solo los orígenes del
  frontend.
- **Whitelisting de input:** `ValidationPipe` con `whitelist` + `forbidNonWhitelisted` descarta y
  rechaza campos no declarados; los IDs de ruta se validan con `ParseUUIDPipe`.
- **Rate limiting (recomendado):** aún no incluido; agregar throttling en los endpoints de auth
  (`/auth/*`) y un WAF/limitador en el borde para mitigar fuerza bruta y abuso.
- **Gestión de secretos:** en producción cargar secretos desde un gestor (AWS Secrets Manager /
  SSM), no desde `.env` en imagen. Rotación periódica de los secretos JWT.

---

## 8. Riesgos conocidos

- **Auth interna en modo mock.** Mientras `AUTH_INTERNAL_MODE=mock`, cualquiera que conozca un
  email interno válido obtiene un token. **No usar `mock` en producción**: requiere
  `AUTH_INTERNAL_MODE=azure` con validación real de Entra ID.
- **Sin rate limiting nativo** en los endpoints de auth (ver §7).
- **SLA evaluado al leer**, no por job: no hay alertas proactivas de vencimiento ni filtro
  eficiente por “vencido” a nivel DB.
- **Numeración por conteo anual** (`nextNumero`): posible colisión bajo alta concurrencia de
  altas; conviene migrar a una secuencia de Postgres.
- **Adjuntos en disco local** (`LocalStorage`): no apto para múltiples réplicas ni durabilidad;
  migrar a S3 antes de escalar horizontalmente (ver `AWS_DEPLOYMENT.md`).
- **Body de hasta 15 MB** para adjuntos base64: riesgo de presión de memoria con muchas subidas
  concurrentes.
