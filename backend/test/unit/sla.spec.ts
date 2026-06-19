import { slaVencido } from '../../src/domain/services/sla';
import { EstadoTramite } from '../../src/domain/shared/enums';

describe('Cálculo de SLA', () => {
  const creacion = new Date('2026-01-01T00:00:00Z');

  it('está vencido si pasaron más horas que el SLA y sigue en curso', () => {
    const now = new Date('2026-01-04T00:00:00Z'); // 72h después
    expect(slaVencido(EstadoTramite.EN_REVISION, creacion, 48, now)).toBe(true);
  });

  it('no está vencido si aún no se cumplió el SLA', () => {
    const now = new Date('2026-01-02T00:00:00Z'); // 24h después
    expect(slaVencido(EstadoTramite.EN_REVISION, creacion, 48, now)).toBe(false);
  });

  it('los estados resueltos/terminales nunca cuentan como vencidos', () => {
    const now = new Date('2027-01-01T00:00:00Z');
    for (const e of [
      EstadoTramite.APROBADO,
      EstadoTramite.RECHAZADO,
      EstadoTramite.CANCELADO,
      EstadoTramite.CERRADO,
    ]) {
      expect(slaVencido(e, creacion, 1, now)).toBe(false);
    }
  });
});
