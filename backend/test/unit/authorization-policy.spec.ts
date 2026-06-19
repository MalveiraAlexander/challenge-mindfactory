import { AuthorizationPolicy } from '../../src/domain/services/AuthorizationPolicy';
import { Actor } from '../../src/domain/value-objects/Actor';
import { RolInterno, EstadoTramite } from '../../src/domain/shared/enums';
import { AuthorizationError } from '../../src/domain/shared/errors';
import { AREA_COMPRAS, AREA_LEGAL, EXT_ID, makeTramite } from './_factories';

describe('AuthorizationPolicy — permisos de visibilidad y operación', () => {
  const tramiteLegal = makeTramite({ areaActualId: AREA_LEGAL });

  it('un externo solo ve trámites donde participa', () => {
    expect(AuthorizationPolicy.puedeVer(Actor.externo(EXT_ID), tramiteLegal)).toBe(true);
    expect(AuthorizationPolicy.puedeVer(Actor.externo('otro'), tramiteLegal)).toBe(false);
  });

  it('un OPERADOR solo ve trámites de su área', () => {
    const opLegal = Actor.interno('o', RolInterno.OPERADOR, AREA_LEGAL);
    const opCompras = Actor.interno('o', RolInterno.OPERADOR, AREA_COMPRAS);
    expect(AuthorizationPolicy.puedeVer(opLegal, tramiteLegal)).toBe(true);
    expect(AuthorizationPolicy.puedeVer(opCompras, tramiteLegal)).toBe(false);
  });

  it('ADMIN y AUDITOR ven cualquier área', () => {
    expect(
      AuthorizationPolicy.puedeVer(
        Actor.interno('a', RolInterno.ADMIN, AREA_COMPRAS),
        tramiteLegal,
      ),
    ).toBe(true);
    expect(
      AuthorizationPolicy.puedeVer(
        Actor.interno('a', RolInterno.AUDITOR, AREA_COMPRAS),
        tramiteLegal,
      ),
    ).toBe(true);
  });

  it('AUDITOR es de solo lectura: no puede operar', () => {
    const auditor = Actor.interno('a', RolInterno.AUDITOR, AREA_LEGAL);
    expect(() => AuthorizationPolicy.assertPuedeOperar(auditor, tramiteLegal)).toThrow(
      AuthorizationError,
    );
  });

  it('un externo ajeno no puede operar', () => {
    expect(() =>
      AuthorizationPolicy.assertPuedeOperar(Actor.externo('otro'), tramiteLegal),
    ).toThrow(AuthorizationError);
  });

  it('un trámite sin área (BORRADOR recién creado) es visible para internos con scope', () => {
    const t = makeTramite({ areaActualId: null, estado: EstadoTramite.BORRADOR });
    const op = Actor.interno('o', RolInterno.OPERADOR, AREA_COMPRAS);
    expect(AuthorizationPolicy.puedeVer(op, t)).toBe(true);
  });
});
