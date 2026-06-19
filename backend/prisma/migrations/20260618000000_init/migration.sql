-- CreateEnum
CREATE TYPE "RolInterno" AS ENUM ('ADMIN', 'MESA_ENTRADA', 'OPERADOR', 'SUPERVISOR', 'AUDITOR');

-- CreateEnum
CREATE TYPE "EstadoExterno" AS ENUM ('PENDIENTE_VERIFICACION', 'ACTIVO', 'BLOQUEADO');

-- CreateEnum
CREATE TYPE "OrigenTramite" AS ENUM ('INTERNO_INTERNO', 'INTERNO_EXTERNO', 'EXTERNO_INTERNO');

-- CreateEnum
CREATE TYPE "EstadoTramite" AS ENUM ('BORRADOR', 'INGRESADO', 'EN_REVISION', 'OBSERVADO', 'ESPERANDO_EXTERNO', 'ESPERANDO_INTERNO', 'APROBADO', 'RECHAZADO', 'CANCELADO', 'CERRADO');

-- CreateEnum
CREATE TYPE "Prioridad" AS ENUM ('BAJA', 'MEDIA', 'ALTA', 'URGENTE');

-- CreateEnum
CREATE TYPE "AccionMovimiento" AS ENUM ('CREAR', 'INGRESAR', 'TOMAR', 'ASIGNAR', 'DERIVAR', 'OBSERVAR', 'RESPONDER_OBSERVACION', 'SOLICITAR_INTERVENCION_EXTERNA', 'RESPONDER_INTERVENCION_EXTERNA', 'APROBAR', 'RECHAZAR', 'CANCELAR', 'CERRAR');

-- CreateEnum
CREATE TYPE "TipoUsuario" AS ENUM ('INTERNO', 'EXTERNO');

-- CreateEnum
CREATE TYPE "VisibilidadComentario" AS ENUM ('INTERNA', 'EXTERNA', 'TODOS');

-- CreateTable
CREATE TABLE "areas" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios_internos" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "area_id" TEXT NOT NULL,
    "rol" "RolInterno" NOT NULL,
    "azure_object_id" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_alta" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_internos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios_externos" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "organizacion" TEXT,
    "estado" "EstadoExterno" NOT NULL DEFAULT 'PENDIENTE_VERIFICACION',
    "password_hash" TEXT,
    "fecha_alta" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_externos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "magic_tokens" (
    "id" TEXT NOT NULL,
    "usuario_externo_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "magic_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_tramite" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "requiere_externo" BOOLEAN NOT NULL DEFAULT false,
    "permite_inicio_externo" BOOLEAN NOT NULL DEFAULT false,
    "sla_horas" INTEGER NOT NULL,
    "area_inicial_id" TEXT,

    CONSTRAINT "tipos_tramite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tramites" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "tipo_tramite_id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "origen" "OrigenTramite" NOT NULL,
    "estado" "EstadoTramite" NOT NULL DEFAULT 'BORRADOR',
    "prioridad" "Prioridad" NOT NULL DEFAULT 'MEDIA',
    "area_actual_id" TEXT,
    "usuario_asignado_id" TEXT,
    "usuario_externo_id" TEXT,
    "creado_por_tipo" "TipoUsuario" NOT NULL,
    "creado_por_id" TEXT NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,
    "fecha_cierre" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "tramites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimientos_tramite" (
    "id" TEXT NOT NULL,
    "tramite_id" TEXT NOT NULL,
    "estado_anterior" "EstadoTramite",
    "estado_nuevo" "EstadoTramite" NOT NULL,
    "area_anterior_id" TEXT,
    "area_nueva_id" TEXT,
    "usuario_tipo" "TipoUsuario" NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "accion" "AccionMovimiento" NOT NULL,
    "comentario" TEXT,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_tramite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documentos_tramite" (
    "id" TEXT NOT NULL,
    "tramite_id" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "storage_key" TEXT NOT NULL,
    "visibilidad" "VisibilidadComentario" NOT NULL DEFAULT 'TODOS',
    "subido_por_tipo" "TipoUsuario" NOT NULL,
    "subido_por_id" TEXT NOT NULL,
    "fecha_carga" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documentos_tramite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comentarios_tramite" (
    "id" TEXT NOT NULL,
    "tramite_id" TEXT NOT NULL,
    "mensaje" TEXT NOT NULL,
    "visibilidad" "VisibilidadComentario" NOT NULL DEFAULT 'TODOS',
    "autor_tipo" "TipoUsuario" NOT NULL,
    "autor_id" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comentarios_tramite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "areas_codigo_key" ON "areas"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_internos_email_key" ON "usuarios_internos"("email");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_internos_azure_object_id_key" ON "usuarios_internos"("azure_object_id");

-- CreateIndex
CREATE INDEX "usuarios_internos_area_id_idx" ON "usuarios_internos"("area_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_externos_email_key" ON "usuarios_externos"("email");

-- CreateIndex
CREATE UNIQUE INDEX "magic_tokens_token_hash_key" ON "magic_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "magic_tokens_usuario_externo_id_idx" ON "magic_tokens"("usuario_externo_id");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_tramite_codigo_key" ON "tipos_tramite"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "tramites_numero_key" ON "tramites"("numero");

-- CreateIndex
CREATE INDEX "tramites_estado_idx" ON "tramites"("estado");

-- CreateIndex
CREATE INDEX "tramites_origen_idx" ON "tramites"("origen");

-- CreateIndex
CREATE INDEX "tramites_area_actual_id_idx" ON "tramites"("area_actual_id");

-- CreateIndex
CREATE INDEX "tramites_usuario_externo_id_idx" ON "tramites"("usuario_externo_id");

-- CreateIndex
CREATE INDEX "movimientos_tramite_tramite_id_idx" ON "movimientos_tramite"("tramite_id");

-- CreateIndex
CREATE INDEX "documentos_tramite_tramite_id_idx" ON "documentos_tramite"("tramite_id");

-- CreateIndex
CREATE INDEX "comentarios_tramite_tramite_id_idx" ON "comentarios_tramite"("tramite_id");

-- AddForeignKey
ALTER TABLE "usuarios_internos" ADD CONSTRAINT "usuarios_internos_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "magic_tokens" ADD CONSTRAINT "magic_tokens_usuario_externo_id_fkey" FOREIGN KEY ("usuario_externo_id") REFERENCES "usuarios_externos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_tramite" ADD CONSTRAINT "tipos_tramite_area_inicial_id_fkey" FOREIGN KEY ("area_inicial_id") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tramites" ADD CONSTRAINT "tramites_tipo_tramite_id_fkey" FOREIGN KEY ("tipo_tramite_id") REFERENCES "tipos_tramite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tramites" ADD CONSTRAINT "tramites_area_actual_id_fkey" FOREIGN KEY ("area_actual_id") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tramites" ADD CONSTRAINT "tramites_usuario_asignado_id_fkey" FOREIGN KEY ("usuario_asignado_id") REFERENCES "usuarios_internos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tramites" ADD CONSTRAINT "tramites_usuario_externo_id_fkey" FOREIGN KEY ("usuario_externo_id") REFERENCES "usuarios_externos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_tramite" ADD CONSTRAINT "movimientos_tramite_tramite_id_fkey" FOREIGN KEY ("tramite_id") REFERENCES "tramites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_tramite" ADD CONSTRAINT "movimientos_tramite_area_anterior_id_fkey" FOREIGN KEY ("area_anterior_id") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_tramite" ADD CONSTRAINT "movimientos_tramite_area_nueva_id_fkey" FOREIGN KEY ("area_nueva_id") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_tramite" ADD CONSTRAINT "documentos_tramite_tramite_id_fkey" FOREIGN KEY ("tramite_id") REFERENCES "tramites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios_tramite" ADD CONSTRAINT "comentarios_tramite_tramite_id_fkey" FOREIGN KEY ("tramite_id") REFERENCES "tramites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

