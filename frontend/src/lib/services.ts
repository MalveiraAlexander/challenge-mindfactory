import { apiFor } from './apiClient';
import type { Portal } from './storage';
import type {
  Tramite,
  TramiteListResponse,
  Movimiento,
  Comentario,
  Documento,
  Area,
  TipoTramite,
  DashboardData,
  InternalUser,
  ExternalUser,
  ExternalUserOption,
  Origen,
  Prioridad,
  Visibilidad,
} from './types';

// ---------- Auth ----------
export async function internalLogin(
  email: string,
): Promise<{ accessToken: string; usuario: InternalUser }> {
  const { data } = await apiFor('internal').post('/auth/internal/login', { email });
  return data;
}

export async function internalMe(): Promise<InternalUser> {
  const { data } = await apiFor('internal').get('/auth/internal/me');
  return data;
}

export async function externalLogin(
  email: string,
  password?: string,
): Promise<{ accessToken?: string; usuario?: ExternalUser; magicLinkSent?: boolean }> {
  const body: Record<string, unknown> = { email };
  if (password) body.password = password;
  const { data } = await apiFor('external').post('/auth/external/login', body);
  return data;
}

export async function externalRegister(input: {
  nombre: string;
  email: string;
  documento: string;
  organizacion?: string;
  password?: string;
}): Promise<{ id: string }> {
  const { data } = await apiFor('external').post('/auth/external/register', input);
  return data;
}

export async function externalMagicVerify(
  token: string,
): Promise<{ accessToken: string; usuario: ExternalUser }> {
  const { data } = await apiFor('external').post('/auth/external/magic/verify', { token });
  return data;
}

export async function externalMe(): Promise<ExternalUser> {
  const { data } = await apiFor('external').get('/auth/me');
  return data;
}

// ---------- Trámites ----------
export interface TramiteFilters {
  estado?: string;
  origen?: string;
  prioridad?: string;
  areaActualId?: string;
  texto?: string;
  desde?: string;
  hasta?: string;
  page?: number;
  pageSize?: number;
}

export async function listTramites(
  portal: Portal,
  filters: TramiteFilters = {},
): Promise<TramiteListResponse> {
  const params: Record<string, unknown> = {};
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) params[k] = v;
  });
  const { data } = await apiFor(portal).get('/tramites', { params });
  return data;
}

export async function getTramite(portal: Portal, id: string): Promise<Tramite> {
  const { data } = await apiFor(portal).get(`/tramites/${id}`);
  return data;
}

export async function createTramite(
  portal: Portal,
  input: {
    tipoTramiteId: string;
    titulo: string;
    descripcion: string;
    origen: Origen;
    prioridad?: Prioridad;
    areaDestinoId?: string;
    usuarioExternoId?: string;
  },
): Promise<{ id: string }> {
  const { data } = await apiFor(portal).post('/tramites', input);
  return data;
}

export async function getHistorial(portal: Portal, id: string): Promise<Movimiento[]> {
  const { data } = await apiFor(portal).get(`/tramites/${id}/historial`);
  return data;
}

// ---------- Workflow actions ----------
export async function workflowAction(
  portal: Portal,
  id: string,
  action: string,
  body: Record<string, unknown> = {},
): Promise<void> {
  await apiFor(portal).post(`/tramites/${id}/${action}`, body);
}

// ---------- Comentarios ----------
export async function listComentarios(portal: Portal, id: string): Promise<Comentario[]> {
  const { data } = await apiFor(portal).get(`/tramites/${id}/comentarios`);
  return data;
}

export async function addComentario(
  portal: Portal,
  id: string,
  mensaje: string,
  visibilidad?: Visibilidad,
): Promise<Comentario> {
  const body: Record<string, unknown> = { mensaje };
  if (visibilidad) body.visibilidad = visibilidad;
  const { data } = await apiFor(portal).post(`/tramites/${id}/comentarios`, body);
  return data;
}

// ---------- Documentos ----------
export async function listDocumentos(portal: Portal, id: string): Promise<Documento[]> {
  const { data } = await apiFor(portal).get(`/tramites/${id}/documentos`);
  return data;
}

export async function uploadDocumento(
  portal: Portal,
  id: string,
  input: {
    nombreArchivo: string;
    mimeType: string;
    contentBase64: string;
    visibilidad?: Visibilidad;
  },
): Promise<Documento> {
  const { data } = await apiFor(portal).post(`/tramites/${id}/documentos`, input);
  return data;
}

export async function downloadDocumento(
  portal: Portal,
  tramiteId: string,
  documentoId: string,
): Promise<Blob> {
  const { data } = await apiFor(portal).get(`/tramites/${tramiteId}/documentos/${documentoId}`, {
    responseType: 'blob',
  });
  return data as Blob;
}

// ---------- Config ----------
export async function listAreas(): Promise<Area[]> {
  const { data } = await apiFor('internal').get('/areas');
  return data;
}

export async function createArea(input: {
  nombre: string;
  codigo: string;
  activa?: boolean;
}): Promise<Area> {
  const { data } = await apiFor('internal').post('/areas', input);
  return data;
}

export async function updateArea(
  id: string,
  input: Partial<{ nombre: string; codigo: string; activa: boolean }>,
): Promise<Area> {
  const { data } = await apiFor('internal').put(`/areas/${id}`, input);
  return data;
}

export async function listTiposTramite(portal: Portal = 'internal'): Promise<TipoTramite[]> {
  // El catálogo de tipos es accesible a ambas identidades (lo usa el portal externo).
  const { data } = await apiFor(portal).get('/tipos-tramite');
  return data;
}

export interface TipoTramiteInput {
  codigo: string;
  nombre: string;
  descripcion?: string;
  activo?: boolean;
  requiereExterno?: boolean;
  permiteInicioExterno?: boolean;
  slaHoras: number;
  areaInicialId?: string;
}

export async function createTipoTramite(input: TipoTramiteInput): Promise<TipoTramite> {
  const { data } = await apiFor('internal').post('/tipos-tramite', input);
  return data;
}

export async function updateTipoTramite(
  id: string,
  input: Partial<TipoTramiteInput>,
): Promise<TipoTramite> {
  const { data } = await apiFor('internal').put(`/tipos-tramite/${id}`, input);
  return data;
}

// ---------- Usuarios externos (directorio, solo interno) ----------
export async function searchUsuariosExternos(search: string): Promise<ExternalUserOption[]> {
  const { data } = await apiFor('internal').get('/usuarios-externos', {
    params: { search, limit: 10 },
  });
  return data;
}

// ---------- Dashboard ----------
export async function getDashboard(): Promise<DashboardData> {
  const { data } = await apiFor('internal').get('/dashboard');
  return data;
}
