import { AddComentarioUseCase } from '../../src/application/use-cases/comentarios/AddComentarioUseCase';
import { ListComentariosUseCase } from '../../src/application/use-cases/comentarios/ListComentariosUseCase';
import { Actor } from '../../src/domain/value-objects/Actor';
import { RolInterno, VisibilidadComentario } from '../../src/domain/shared/enums';
import { BusinessRuleViolationError } from '../../src/domain/shared/errors';
import { AREA_LEGAL, EXT_ID, makeTramite } from './_factories';

describe('Visibilidad de comentarios', () => {
  const tramite = makeTramite();

  it('un externo no ve comentarios INTERNA (se piden solo EXTERNA/TODOS)', async () => {
    const comentarios = { listByTramite: jest.fn().mockResolvedValue([]) };
    const tramites = { findById: jest.fn().mockResolvedValue(tramite) };
    const uc = new ListComentariosUseCase(tramites as never, comentarios as never);

    await uc.execute('tr-1', Actor.externo(EXT_ID));
    expect(comentarios.listByTramite).toHaveBeenCalledWith('tr-1', [
      VisibilidadComentario.EXTERNA,
      VisibilidadComentario.TODOS,
    ]);
  });

  it('un interno ve todas las visibilidades', async () => {
    const comentarios = { listByTramite: jest.fn().mockResolvedValue([]) };
    const tramites = { findById: jest.fn().mockResolvedValue(tramite) };
    const uc = new ListComentariosUseCase(tramites as never, comentarios as never);

    await uc.execute('tr-1', Actor.interno('op', RolInterno.OPERADOR, AREA_LEGAL));
    expect(comentarios.listByTramite).toHaveBeenCalledWith('tr-1', [
      VisibilidadComentario.INTERNA,
      VisibilidadComentario.EXTERNA,
      VisibilidadComentario.TODOS,
    ]);
  });

  it('un externo no puede crear un comentario INTERNA', async () => {
    const tramites = { findById: jest.fn().mockResolvedValue(tramite) };
    const comentarios = { create: jest.fn() };
    const clock = { now: () => new Date() };
    const ids = { uuid: () => 'c1' };
    const uc = new AddComentarioUseCase(
      tramites as never,
      comentarios as never,
      clock as never,
      ids as never,
    );

    await expect(
      uc.execute('tr-1', Actor.externo(EXT_ID), 'secreto', VisibilidadComentario.INTERNA),
    ).rejects.toBeInstanceOf(BusinessRuleViolationError);
    expect(comentarios.create).not.toHaveBeenCalled();
  });
});
