import { CreateTramiteUseCase } from '../../src/application/use-cases/tramites/CreateTramiteUseCase';
import { Actor } from '../../src/domain/value-objects/Actor';
import { OrigenTramite, RolInterno } from '../../src/domain/shared/enums';
import { BusinessRuleViolationError } from '../../src/domain/shared/errors';
import { AREA_LEGAL } from './_factories';

function setup(tipoOverrides: Record<string, unknown> = {}) {
  const tipo = {
    id: 'tipo-1',
    codigo: 'X',
    nombre: 'X',
    descripcion: null,
    activo: true,
    requiereExterno: false,
    permiteInicioExterno: true,
    slaHoras: 48,
    areaInicialId: 'area-mesa',
    ...tipoOverrides,
  };
  const created: unknown[] = [];
  const tramites = {
    nextNumero: jest.fn().mockResolvedValue('TR-2026-00001'),
    createWithMovimiento: jest.fn().mockImplementation((t) => {
      created.push(t);
      return Promise.resolve();
    }),
  };
  const tipos = { findById: jest.fn().mockResolvedValue(tipo) };
  const areas = { findById: jest.fn().mockResolvedValue({ id: 'area-mesa', nombre: 'Mesa' }) };
  const externos = { findById: jest.fn().mockResolvedValue({ id: 'ext-1', nombre: 'Juan' }) };
  const clock = { now: () => new Date('2026-01-01T00:00:00Z') };
  const ids = { uuid: () => 'new-id', randomToken: () => 't', hashToken: () => 'h' };

  const uc = new CreateTramiteUseCase(
    tramites as never,
    tipos as never,
    areas as never,
    externos as never,
    clock as never,
    ids as never,
  );
  return { uc, tramites, tipos };
}

describe('CreateTramiteUseCase', () => {
  it('crea un trámite externo cuando el tipo permite inicio externo', async () => {
    const { uc, tramites } = setup({ permiteInicioExterno: true });
    const id = await uc.execute(
      {
        tipoTramiteId: 'tipo-1',
        titulo: 't',
        descripcion: 'd',
        origen: OrigenTramite.EXTERNO_INTERNO,
      },
      Actor.externo('ext-1'),
    );
    expect(id).toBe('new-id');
    expect(tramites.createWithMovimiento).toHaveBeenCalledTimes(1);
  });

  it('rechaza inicio externo si el tipo no lo permite', async () => {
    const { uc } = setup({ permiteInicioExterno: false });
    await expect(
      uc.execute(
        {
          tipoTramiteId: 'tipo-1',
          titulo: 't',
          descripcion: 'd',
          origen: OrigenTramite.EXTERNO_INTERNO,
        },
        Actor.externo('ext-1'),
      ),
    ).rejects.toBeInstanceOf(BusinessRuleViolationError);
  });

  it('crea un trámite interno-interno con área destino', async () => {
    const { uc, tramites } = setup({ areaInicialId: AREA_LEGAL });
    await uc.execute(
      {
        tipoTramiteId: 'tipo-1',
        titulo: 't',
        descripcion: 'd',
        origen: OrigenTramite.INTERNO_INTERNO,
        areaDestinoId: AREA_LEGAL,
      },
      Actor.interno('op-1', RolInterno.OPERADOR, AREA_LEGAL),
    );
    expect(tramites.createWithMovimiento).toHaveBeenCalled();
  });
});
