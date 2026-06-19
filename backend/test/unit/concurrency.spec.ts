import { AprobarTramiteUseCase } from '../../src/application/use-cases/tramites/AprobarTramiteUseCase';
import { TomarTramiteUseCase } from '../../src/application/use-cases/tramites/TomarTramiteUseCase';
import { Actor } from '../../src/domain/value-objects/Actor';
import { EstadoTramite, RolInterno } from '../../src/domain/shared/enums';
import { ConflictError } from '../../src/domain/shared/errors';
import { AREA_LEGAL, makeTramite } from './_factories';

const clock = { now: () => new Date() };
const operador = Actor.interno('op-1', RolInterno.OPERADOR, AREA_LEGAL);

describe('Concurrencia — control de versión optimista', () => {
  it('si saveTransition devuelve false (versión desfasada) se lanza ConflictError (409)', async () => {
    const tramite = makeTramite({ estado: EstadoTramite.EN_REVISION });
    const tramites = {
      findById: jest.fn().mockResolvedValue(tramite),
      saveTransition: jest.fn().mockResolvedValue(false), // otro proceso ya avanzó la versión
    };
    const uc = new AprobarTramiteUseCase(tramites as never, clock as never);

    await expect(uc.execute('tr-1', operador)).rejects.toBeInstanceOf(ConflictError);
  });

  it('dos "tomar" concurrentes: el segundo (versión vieja) falla con ConflictError', async () => {
    let saved = false;
    const tramites = {
      // cada actor carga su propia copia del agregado en la MISMA versión (INGRESADO, v0)
      findById: jest
        .fn()
        .mockImplementation(() =>
          Promise.resolve(makeTramite({ estado: EstadoTramite.INGRESADO })),
        ),
      // primer save gana; el segundo (misma expectedVersion) pierde por desfase de versión
      saveTransition: jest.fn().mockImplementation(() => {
        if (saved) return Promise.resolve(false);
        saved = true;
        return Promise.resolve(true);
      }),
    };
    const uc = new TomarTramiteUseCase(tramites as never, clock as never);

    await expect(uc.execute('tr-1', operador)).resolves.toBeUndefined();
    await expect(uc.execute('tr-1', operador)).rejects.toBeInstanceOf(ConflictError);
  });
});
