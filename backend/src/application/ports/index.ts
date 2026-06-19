import { RolInterno, TipoUsuario } from '../../domain/shared/enums';

// ───────────────────────────── Tokens de inyección ──────────────────────────
export const CLOCK = Symbol('Clock');
export const ID_GENERATOR = Symbol('IdGenerator');
export const PASSWORD_HASHER = Symbol('PasswordHasher');
export const TOKEN_SERVICE = Symbol('TokenService');
export const MAILER = Symbol('Mailer');
export const STORAGE = Symbol('Storage');

/** Reloj inyectable: hace que las reglas de tiempo (SLA, expiraciones) sean testeables. */
export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  uuid(): string;
  /** Token aleatorio url-safe (para magic links). */
  randomToken(bytes?: number): string;
  /** Hash determinístico (sha256) para guardar/buscar tokens sin almacenarlos en claro. */
  hashToken(token: string): string;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

/** Claims comunes que el backend extrae de cualquier identidad. */
export interface InternalClaims {
  sub: string; // azureObjectId (emulado o real)
  email: string;
  name: string;
  roles?: string[];
}

export interface InternalSession {
  usuarioId: string;
  email: string;
  rol: RolInterno;
  areaId: string;
  tipo: TipoUsuario.INTERNO;
}

export interface ExternalSession {
  usuarioId: string;
  email: string;
  tipo: TipoUsuario.EXTERNO;
}

/** Emisión/verificación de JWT separados por tipo de identidad. */
export interface TokenService {
  signInternal(payload: {
    usuarioId: string;
    email: string;
    rol: RolInterno;
    areaId: string;
  }): string;
  verifyInternal(token: string): InternalSession;
  signExternal(payload: { usuarioId: string; email: string }): string;
  verifyExternal(token: string): ExternalSession;
}

export interface Mailer {
  send(input: { to: string; subject: string; html: string; text?: string }): Promise<void>;
}

export interface StoredFile {
  storageKey: string;
  size: number;
}

export interface Storage {
  save(input: { filename: string; mimeType: string; content: Buffer }): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer>;
  remove(storageKey: string): Promise<void>;
}
