import type { EstadoTramite, Prioridad } from './types';

export interface WorkflowActionDef {
  /** endpoint segment, e.g. 'ingresar' */
  action: string;
  label: string;
  /** color for the MUI button */
  color: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  /** requires a comentario in the body */
  requiresComment?: boolean;
  /** extra fields beyond comentario */
  extraField?: 'usuarioAsignadoId' | 'areaDestinoId';
  /** restricted to certain roles (internal). undefined => any internal */
  portal: 'internal' | 'external' | 'both';
}

// Internal workflow buttons available per estado.
const INTERNAL_ACTIONS: Record<EstadoTramite, WorkflowActionDef[]> = {
  BORRADOR: [
    { action: 'ingresar', label: 'Ingresar', color: 'primary', portal: 'internal' },
    { action: 'cancelar', label: 'Cancelar', color: 'error', portal: 'internal' },
  ],
  INGRESADO: [
    { action: 'tomar', label: 'Tomar', color: 'primary', portal: 'internal' },
    {
      action: 'asignar',
      label: 'Asignar',
      color: 'info',
      extraField: 'usuarioAsignadoId',
      portal: 'internal',
    },
    {
      action: 'derivar',
      label: 'Derivar',
      color: 'secondary',
      extraField: 'areaDestinoId',
      portal: 'internal',
    },
    { action: 'cancelar', label: 'Cancelar', color: 'error', portal: 'internal' },
  ],
  EN_REVISION: [
    {
      action: 'observar',
      label: 'Observar',
      color: 'warning',
      requiresComment: true,
      portal: 'internal',
    },
    {
      action: 'solicitar-intervencion-externa',
      label: 'Solicitar interv. externa',
      color: 'info',
      portal: 'internal',
    },
    {
      action: 'derivar',
      label: 'Derivar',
      color: 'secondary',
      extraField: 'areaDestinoId',
      portal: 'internal',
    },
    {
      action: 'asignar',
      label: 'Asignar',
      color: 'info',
      extraField: 'usuarioAsignadoId',
      portal: 'internal',
    },
    { action: 'aprobar', label: 'Aprobar', color: 'success', portal: 'internal' },
    {
      action: 'rechazar',
      label: 'Rechazar',
      color: 'error',
      requiresComment: true,
      portal: 'internal',
    },
    { action: 'cancelar', label: 'Cancelar', color: 'error', portal: 'internal' },
  ],
  OBSERVADO: [{ action: 'cancelar', label: 'Cancelar', color: 'error', portal: 'internal' }],
  ESPERANDO_EXTERNO: [
    { action: 'cancelar', label: 'Cancelar', color: 'error', portal: 'internal' },
  ],
  ESPERANDO_INTERNO: [
    {
      action: 'responder-intervencion-externa',
      label: 'Responder interv.',
      color: 'primary',
      portal: 'internal',
    },
    { action: 'aprobar', label: 'Aprobar', color: 'success', portal: 'internal' },
    {
      action: 'rechazar',
      label: 'Rechazar',
      color: 'error',
      requiresComment: true,
      portal: 'internal',
    },
  ],
  APROBADO: [{ action: 'cerrar', label: 'Cerrar', color: 'success', portal: 'internal' }],
  RECHAZADO: [{ action: 'cerrar', label: 'Cerrar', color: 'secondary', portal: 'internal' }],
  CANCELADO: [],
  CERRADO: [],
};

// External-facing actions per estado.
const EXTERNAL_ACTIONS: Partial<Record<EstadoTramite, WorkflowActionDef[]>> = {
  OBSERVADO: [
    {
      action: 'responder-observacion',
      label: 'Responder observación',
      color: 'primary',
      requiresComment: true,
      portal: 'external',
    },
  ],
  ESPERANDO_EXTERNO: [
    {
      action: 'responder-intervencion-externa',
      label: 'Responder intervención',
      color: 'primary',
      portal: 'external',
    },
  ],
};

export function actionsForEstado(
  portal: 'internal' | 'external',
  estado: EstadoTramite,
): WorkflowActionDef[] {
  if (portal === 'internal') {
    // internal can also respond observation when it originated internally
    const base = INTERNAL_ACTIONS[estado] ?? [];
    if (estado === 'OBSERVADO') {
      return [
        {
          action: 'responder-observacion',
          label: 'Responder observación',
          color: 'primary',
          requiresComment: true,
          portal: 'internal',
        },
        ...base,
      ];
    }
    return base;
  }
  return EXTERNAL_ACTIONS[estado] ?? [];
}

export const ESTADO_COLORS: Record<
  EstadoTramite,
  'default' | 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info'
> = {
  BORRADOR: 'default',
  INGRESADO: 'info',
  EN_REVISION: 'primary',
  OBSERVADO: 'warning',
  ESPERANDO_EXTERNO: 'warning',
  ESPERANDO_INTERNO: 'info',
  APROBADO: 'success',
  RECHAZADO: 'error',
  CANCELADO: 'default',
  CERRADO: 'secondary',
};

export const PRIORIDAD_COLORS: Record<
  Prioridad,
  'default' | 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info'
> = {
  BAJA: 'default',
  MEDIA: 'info',
  ALTA: 'warning',
  URGENTE: 'error',
};

export const ESTADOS: EstadoTramite[] = [
  'BORRADOR',
  'INGRESADO',
  'EN_REVISION',
  'OBSERVADO',
  'ESPERANDO_EXTERNO',
  'ESPERANDO_INTERNO',
  'APROBADO',
  'RECHAZADO',
  'CANCELADO',
  'CERRADO',
];

export const PRIORIDADES: Prioridad[] = ['BAJA', 'MEDIA', 'ALTA', 'URGENTE'];

export const ORIGENES = ['INTERNO_INTERNO', 'INTERNO_EXTERNO', 'EXTERNO_INTERNO'] as const;
