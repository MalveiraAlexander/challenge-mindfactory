import { RolInterno, TipoUsuario } from '../shared/enums';

/**
 * Identidad del usuario que ejecuta una acción de workflow.
 * El dominio razona sobre el Actor (tipo + rol + área) sin conocer JWT ni HTTP.
 */
export class Actor {
  private constructor(
    public readonly tipo: TipoUsuario,
    public readonly id: string,
    public readonly rol: RolInterno | null,
    public readonly areaId: string | null,
  ) {}

  static interno(id: string, rol: RolInterno, areaId: string): Actor {
    return new Actor(TipoUsuario.INTERNO, id, rol, areaId);
  }

  static externo(id: string): Actor {
    return new Actor(TipoUsuario.EXTERNO, id, null, null);
  }

  get esInterno(): boolean {
    return this.tipo === TipoUsuario.INTERNO;
  }

  get esExterno(): boolean {
    return this.tipo === TipoUsuario.EXTERNO;
  }

  tieneRol(...roles: RolInterno[]): boolean {
    return this.rol !== null && roles.includes(this.rol);
  }
}
