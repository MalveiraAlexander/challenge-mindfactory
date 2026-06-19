# AWS Deployment — BPM Trámites de Oficina

Propuesta de despliegue en AWS para el backend (NestJS/Fastify) y el frontend (Next.js),
sustituyendo los adapters de desarrollo (`LocalStorage`, mailer dev) por servicios gestionados.
La arquitectura prioriza un esquema realista y de bajo costo operativo: contenedores en **ECS
Fargate** detrás de un **ALB**, base **RDS PostgreSQL**, secretos en **Secrets Manager** y
estáticos/documentos en **S3 + CloudFront**.

---

## 1. Diagrama de arquitectura

```
                              Internet
                                 │
                                 ▼
                        ┌─────────────────┐
                        │   CloudFront    │  (CDN: frontend + assets)
                        └───┬─────────┬───┘
                  estáticos │         │ /api/*
            ┌───────────────┘         └──────────────┐
            ▼                                         ▼
   ┌─────────────────┐                       ┌─────────────────┐
   │  S3 (web build) │                       │   WAF  +  ALB   │  (HTTPS, ACM cert)
   └─────────────────┘                       └───┬─────────┬───┘
                                                 │         │
                                  target group   │         │  target group
                                     /api/*       ▼         ▼   (web SSR, opcional)
                                       ┌──────────────┐  ┌──────────────┐
                                       │ ECS Fargate  │  │ ECS Fargate  │
                                       │  api service │  │  web service │
                                       │ (NestJS:3001)│  │ (Next.js:3000)│
                                       └──────┬───────┘  └──────────────┘
                                              │ (SG: solo desde ECS)
                       ┌──────────────────────┼───────────────────────┐
                       ▼                      ▼                       ▼
              ┌─────────────────┐   ┌──────────────────┐    ┌──────────────────┐
              │ RDS PostgreSQL  │   │ Secrets Manager  │    │ S3 (documentos)  │
              │  (Multi-AZ)     │   │ JWT / DB / SMTP  │    │  adjuntos        │
              └─────────────────┘   └──────────────────┘    └──────────────────┘

   Observabilidad:  CloudWatch Logs + Metrics + Alarms   ·   ECR (imágenes de contenedor)
   Migraciones:     ECS one-off task  `prisma migrate deploy`  (pre-rollout)
```

> El frontend puede servirse como **export estático en S3+CloudFront** o, si requiere SSR, como
> un **servicio web en Fargate** detrás del mismo ALB. El diagrama contempla ambas opciones; se
> recomienda S3+CloudFront salvo que el SSR/ISR de Next.js sea imprescindible.

---

## 2. Componentes

| AWS                                 | Rol                                                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ECS Fargate**                     | Servicios `api` (NestJS:3001) y, opcionalmente, `web` (Next.js:3000). Sin gestión de servidores. Autoscaling por CPU/memoria/requests.                                                |
| **ALB**                             | Balanceo HTTPS (cert en ACM). Routing por path: `/api/*` → target group del api; resto → web (o CloudFront). Health check a `/api/health`.                                            |
| **WAF**                             | Asociado al ALB (o a CloudFront). Reglas administradas (OWASP), rate limiting, bloqueo geográfico/IP.                                                                                 |
| **RDS PostgreSQL**                  | Base gestionada, Multi-AZ, backups automáticos + snapshots, cifrado en reposo (KMS). En subnet privada; SG que solo acepta tráfico desde el SG del servicio `api`.                    |
| **Secrets Manager**                 | `JWT_INTERNAL_SECRET`, `JWT_EXTERNAL_SECRET`, `MAGIC_LINK_SECRET`, `DATABASE_URL`/credenciales RDS, SMTP. Inyectados a la task como `secrets` (no en la imagen). Rotación gestionada. |
| **S3 (documentos)**                 | Reemplaza `LocalStorage`. El adapter `Storage` se implementa con el SDK de S3; subidas privadas y descargas vía URL prefirmada. Cifrado SSE-KMS, versionado.                          |
| **S3 + CloudFront (web/estáticos)** | Build del frontend y assets. CloudFront como CDN/TLS y origen único de cara a Internet.                                                                                               |
| **CloudWatch**                      | Logs de contenedores (log driver `awslogs`), métricas de ECS/RDS/ALB y alarmas (ver `PRODUCTION_NOTES.md`).                                                                           |
| **ECR**                             | Registro de imágenes Docker de `api` y `web`, con escaneo de vulnerabilidades.                                                                                                        |
| **SES** (opcional)                  | Reemplazo del mailer dev para el envío real de magic links (`MAIL_TRANSPORT=smtp` o SDK SES).                                                                                         |

---

## 3. Estrategia de migraciones

Las migraciones **no** se ejecutan dentro del contenedor de la app en arranque (evita que N
réplicas migren en paralelo). Se ejecutan **antes del rollout** como paso explícito:

- **ECS one-off task** (o **CodeBuild step** en el pipeline) que corre
  `npx prisma migrate deploy` usando la **misma imagen** del api y las credenciales de RDS desde
  Secrets Manager.
- El pipeline solo promueve el nuevo _task definition_ del servicio si la migración terminó OK.
- Preferir migraciones **expand/contract** (aditivas y compatibles hacia atrás) para permitir
  despliegues sin downtime y rollback de la app sin rollback de DB.
- El seed (`npm run prisma:seed`) se ejecuta **solo** en entornos no productivos (staging/QA),
  nunca contra producción.

---

## 4. Estrategia de rollback

- **Imágenes inmutables con tag por commit** (`api:<git-sha>`), nunca `latest`. Cada despliegue
  apunta a un tag fijo.
- **Revisión previa del task definition.** Volver a la _task definition revision_ anterior en ECS
  re-despliega la versión previa de inmediato (o usar despliegue azul/verde con CodeDeploy y
  _shift_ de tráfico controlado).
- **DB:** las migraciones aditivas permiten que la versión anterior de la app siga funcionando.
  Para migraciones que ya alteraron datos, **el rollback de DB no es automático**: usar
  `prisma migrate resolve` para reconciliar estado y restaurar desde snapshot RDS solo como
  último recurso. Esta es la razón de preferir expand/contract.
- **Frontend:** invalidar la distribución de CloudFront y re-publicar el build anterior desde S3
  (versionado activado).

---

## 5. CI/CD (GitHub Actions → ECR → ECS)

```
push / PR a main
      │
      ▼
┌──────────────────────────────────────────────────────────────┐
│  CI: install · lint · test (backend Jest + frontend Vitest)   │
│      build (nest build / next build)                          │
└───────────────┬──────────────────────────────────────────────┘
                │ (solo en main, tras tests verdes)
                ▼
┌──────────────────────────────────────────────────────────────┐
│  Build & push imágenes a ECR  (api:<sha>, web:<sha>)          │
│  Auth a AWS vía OIDC (sin llaves estáticas)                   │
└───────────────┬──────────────────────────────────────────────┘
                ▼
┌──────────────────────────────────────────────────────────────┐
│  Migraciones: ECS run-task  `prisma migrate deploy`           │
│  (gate: continúa solo si OK)                                  │
└───────────────┬──────────────────────────────────────────────┘
                ▼
┌──────────────────────────────────────────────────────────────┐
│  Deploy: actualizar servicios ECS a la nueva task definition  │
│  (rolling o azul/verde con CodeDeploy)                        │
│  Post-deploy: smoke tests contra /api/health y un circuito    │
└──────────────────────────────────────────────────────────────┘
```

- **OIDC** entre GitHub Actions y un rol IAM (sin secretos de AWS de larga vida en el repo).
- **Gates:** tests + lint obligatorios; migración obligatoria antes del deploy; smoke test
  post-deploy con rollback automático ante fallo del health check.
- **Entornos:** pipeline por entorno (staging → producción) con aprobación manual para producción.

---

## 6. Notas de configuración

- Variables/secretos de la task (`api`): `DATABASE_URL`, `JWT_*`, `MAGIC_LINK_*`,
  `AUTH_INTERNAL_MODE=azure` (+ `AZURE_*`), `CORS_ORIGIN` (dominio del frontend),
  `STORAGE_DRIVER=s3` (+ bucket/region), `MAIL_TRANSPORT` (SES/SMTP). Mapear `API_PORT=3001`.
- **Health check** del target group y del contenedor → `/api/health`.
- **Subnets privadas** para ECS y RDS; el ALB en subnets públicas. Security Groups con menor
  privilegio (RDS solo desde el SG del api; api solo desde el SG del ALB).
- **Autoscaling** del servicio `api` por CPU y por `RequestCountPerTarget` del ALB.
