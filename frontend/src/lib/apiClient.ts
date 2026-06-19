import axios, { AxiosError, AxiosInstance } from 'axios';
import type { ApiError } from './types';
import { getToken, clearToken, type Portal } from './storage';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

/** Normalized error surfaced to the UI layer. */
export class HttpError extends Error {
  statusCode: number;
  code: string;
  details?: Record<string, string> | unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  /** Field-level validation errors (422) keyed by field name, when present. */
  get fieldErrors(): Record<string, string> | undefined {
    if (this.details && typeof this.details === 'object' && !Array.isArray(this.details)) {
      return this.details as Record<string, string>;
    }
    return undefined;
  }
}

// Callback invoked on 401 so AuthContext can log out + redirect.
let onUnauthorized: ((portal: Portal) => void) | null = null;
export function setUnauthorizedHandler(fn: (portal: Portal) => void): void {
  onUnauthorized = fn;
}

function buildClient(portal: Portal): AxiosInstance {
  const instance = axios.create({ baseURL: API_URL });

  instance.interceptors.request.use((config) => {
    const token = getToken(portal);
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (res) => res,
    (error: AxiosError<ApiError>) => {
      const status = error.response?.status ?? 0;
      const data = error.response?.data;
      const code = data?.code ?? 'NETWORK_ERROR';
      const message =
        data?.message ||
        (status === 0 ? 'No se pudo conectar con el servidor.' : 'Error inesperado.');

      if (status === 401) {
        clearToken(portal);
        onUnauthorized?.(portal);
      }

      return Promise.reject(new HttpError(status, code, message, data?.details));
    },
  );

  return instance;
}

export const internalApi = buildClient('internal');
export const externalApi = buildClient('external');

export function apiFor(portal: Portal): AxiosInstance {
  return portal === 'internal' ? internalApi : externalApi;
}
