import { puedeTransicionar, TRANSICIONES } from '../../src/domain/workflow/transitions';
import { AccionMovimiento, EstadoTramite } from '../../src/domain/shared/enums';

describe('Tabla declarativa de transiciones', () => {
  it('ingresar solo es válido desde BORRADOR', () => {
    expect(puedeTransicionar(EstadoTramite.BORRADOR, AccionMovimiento.INGRESAR)).toBe(true);
    expect(puedeTransicionar(EstadoTramite.EN_REVISION, AccionMovimiento.INGRESAR)).toBe(false);
  });

  it('aprobar/rechazar solo desde EN_REVISION', () => {
    expect(puedeTransicionar(EstadoTramite.EN_REVISION, AccionMovimiento.APROBAR)).toBe(true);
    expect(puedeTransicionar(EstadoTramite.BORRADOR, AccionMovimiento.APROBAR)).toBe(false);
    expect(puedeTransicionar(EstadoTramite.OBSERVADO, AccionMovimiento.RECHAZAR)).toBe(false);
  });

  it('cerrar solo desde APROBADO/RECHAZADO/CANCELADO', () => {
    expect(TRANSICIONES[AccionMovimiento.CERRAR]).toEqual(
      expect.arrayContaining([
        EstadoTramite.APROBADO,
        EstadoTramite.RECHAZADO,
        EstadoTramite.CANCELADO,
      ]),
    );
    expect(puedeTransicionar(EstadoTramite.EN_REVISION, AccionMovimiento.CERRAR)).toBe(false);
  });
});
