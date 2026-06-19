import { Tramite } from '../../src/domain/entities/Tramite';
import { Actor } from '../../src/domain/value-objects/Actor';
import {
  AccionMovimiento,
  EstadoTramite,
  OrigenTramite,
  Prioridad,
  RolInterno,
} from '../../src/domain/shared/enums';
import {
  AuthorizationError,
  BusinessRuleViolationError,
  InvalidTransitionError,
} from '../../src/domain/shared/errors';
import { AREA_LEGAL, EXT_ID, makeTramite } from './_factories';

const operador = Actor.interno('op-1', RolInterno.OPERADOR, AREA_LEGAL);
const supervisor = Actor.interno('sup-1', RolInterno.SUPERVISOR, AREA_LEGAL);
const externo = Actor.externo(EXT_ID);

describe('Tramite — reglas de transición de estados', () => {
  it('ingresar lleva de BORRADOR a INGRESADO', () => {
    const t = makeTramite({ estado: EstadoTramite.BORRADOR });
    const mov = t.ingresar(externo);
    expect(t.estado).toBe(EstadoTramite.INGRESADO);
    expect(mov.accion).toBe(AccionMovimiento.INGRESAR);
    expect(mov.estadoAnterior).toBe(EstadoTramite.BORRADOR);
  });

  it('tomar lleva de INGRESADO a EN_REVISION y asigna al operador', () => {
    const t = makeTramite({ estado: EstadoTramite.INGRESADO });
    t.tomar(operador);
    expect(t.estado).toBe(EstadoTramite.EN_REVISION);
    expect(t.usuarioAsignadoId).toBe('op-1');
  });

  it('observar exige comentario y pasa a OBSERVADO', () => {
    const t = makeTramite({ estado: EstadoTramite.EN_REVISION, usuarioAsignadoId: 'op-1' });
    expect(() => t.observar(operador, '')).toThrow(BusinessRuleViolationError);
    t.observar(operador, 'Falta documentación');
    expect(t.estado).toBe(EstadoTramite.OBSERVADO);
  });

  it('responder-observacion vuelve a INGRESADO', () => {
    const t = makeTramite({ estado: EstadoTramite.OBSERVADO });
    t.responderObservacion(externo, 'Adjunto lo pedido');
    expect(t.estado).toBe(EstadoTramite.INGRESADO);
  });

  it('aprobar desde EN_REVISION pasa a APROBADO', () => {
    const t = makeTramite({ estado: EstadoTramite.EN_REVISION });
    t.aprobar(operador);
    expect(t.estado).toBe(EstadoTramite.APROBADO);
  });

  it('rechazar exige motivo y pasa a RECHAZADO', () => {
    const t = makeTramite({ estado: EstadoTramite.EN_REVISION });
    expect(() => t.rechazar(operador, '')).toThrow(BusinessRuleViolationError);
    t.rechazar(operador, 'No cumple requisitos');
    expect(t.estado).toBe(EstadoTramite.RECHAZADO);
  });

  it('flujo Interno→Externo: solicitar y responder intervención', () => {
    const t = makeTramite({
      estado: EstadoTramite.EN_REVISION,
      origen: OrigenTramite.INTERNO_EXTERNO,
      usuarioExternoId: EXT_ID,
    });
    t.solicitarIntervencionExterna(operador, 'Necesitamos balance');
    expect(t.estado).toBe(EstadoTramite.ESPERANDO_EXTERNO);
    t.responderIntervencionExterna(externo, 'Adjunto balance');
    expect(t.estado).toBe(EstadoTramite.ESPERANDO_INTERNO);
  });

  it('derivar (supervisor) cambia de área y mantiene EN_REVISION', () => {
    const t = makeTramite({ estado: EstadoTramite.EN_REVISION });
    const mov = t.derivar(supervisor, 'area-compras', 'Deriva a compras');
    expect(t.estado).toBe(EstadoTramite.EN_REVISION);
    expect(t.areaActualId).toBe('area-compras');
    expect(mov.areaAnteriorId).toBe(AREA_LEGAL);
    expect(mov.areaNuevaId).toBe('area-compras');
  });
});

describe('Tramite — reglas de negocio clave', () => {
  it('no se puede aprobar un trámite en BORRADOR', () => {
    const t = makeTramite({ estado: EstadoTramite.BORRADOR });
    expect(() => t.aprobar(operador)).toThrow(BusinessRuleViolationError);
  });

  it('no se puede cerrar un trámite que no está aprobado/rechazado/cancelado', () => {
    const t = makeTramite({ estado: EstadoTramite.EN_REVISION });
    expect(() => t.cerrar(operador, new Date())).toThrow(BusinessRuleViolationError);
  });

  it('cerrar un APROBADO setea fechaCierre y pasa a CERRADO', () => {
    const t = makeTramite({ estado: EstadoTramite.APROBADO });
    const now = new Date('2026-02-01T00:00:00Z');
    t.cerrar(supervisor, now);
    expect(t.estado).toBe(EstadoTramite.CERRADO);
    expect(t.fechaCierre).toEqual(now);
  });

  it('un trámite CERRADO no admite más transiciones', () => {
    const t = makeTramite({ estado: EstadoTramite.CERRADO });
    expect(() => t.ingresar(operador)).toThrow(InvalidTransitionError);
    expect(() => t.aprobar(operador)).toThrow();
  });

  it('una acción ilegal para el estado lanza InvalidTransitionError', () => {
    const t = makeTramite({ estado: EstadoTramite.INGRESADO });
    expect(() => t.observar(operador, 'x')).toThrow(InvalidTransitionError);
  });
});

describe('Tramite — permisos a nivel de dominio', () => {
  it('un externo no puede ejecutar acciones internas (tomar/observar/aprobar)', () => {
    const t = makeTramite({ estado: EstadoTramite.INGRESADO });
    expect(() => t.tomar(externo)).toThrow(AuthorizationError);
    expect(() => t.aprobar(externo)).toThrow(AuthorizationError);
  });

  it('un interno no puede responder como externo la intervención externa', () => {
    const t = makeTramite({ estado: EstadoTramite.ESPERANDO_EXTERNO });
    expect(() => t.responderIntervencionExterna(operador)).toThrow(AuthorizationError);
  });

  it('derivar requiere rol SUPERVISOR o ADMIN', () => {
    const t = makeTramite({ estado: EstadoTramite.EN_REVISION });
    expect(() => t.derivar(operador, 'area-compras')).toThrow(AuthorizationError);
  });

  it('un externo ajeno no puede responder una observación de otro', () => {
    const t = makeTramite({ estado: EstadoTramite.OBSERVADO, usuarioExternoId: 'otro' });
    expect(() => t.responderObservacion(externo, 'hola')).toThrow(AuthorizationError);
  });
});

describe('Tramite.crear — creación', () => {
  it('crea un Externo→Interno en BORRADOR a nombre del externo', () => {
    const { tramite, movimiento } = Tramite.crear({
      id: 'x',
      numero: 'TR-2026-00099',
      tipoTramiteId: 'tipo-1',
      titulo: 't',
      descripcion: 'd',
      origen: OrigenTramite.EXTERNO_INTERNO,
      prioridad: Prioridad.MEDIA,
      areaActualId: 'area-mesa',
      usuarioExternoId: null,
      actor: externo,
      now: new Date(),
    });
    expect(tramite.estado).toBe(EstadoTramite.BORRADOR);
    expect(tramite.usuarioExternoId).toBe(EXT_ID);
    expect(movimiento.accion).toBe(AccionMovimiento.CREAR);
  });

  it('un Interno→Externo sin usuario externo es inválido', () => {
    expect(() =>
      Tramite.crear({
        id: 'x',
        numero: 'n',
        tipoTramiteId: 'tipo-1',
        titulo: 't',
        descripcion: 'd',
        origen: OrigenTramite.INTERNO_EXTERNO,
        prioridad: Prioridad.MEDIA,
        areaActualId: 'area-legal',
        usuarioExternoId: null,
        actor: operador,
        now: new Date(),
      }),
    ).toThrow(BusinessRuleViolationError);
  });

  it('un interno no puede iniciar un Externo→Interno', () => {
    expect(() =>
      Tramite.crear({
        id: 'x',
        numero: 'n',
        tipoTramiteId: 'tipo-1',
        titulo: 't',
        descripcion: 'd',
        origen: OrigenTramite.EXTERNO_INTERNO,
        prioridad: Prioridad.MEDIA,
        areaActualId: 'area-mesa',
        usuarioExternoId: null,
        actor: operador,
        now: new Date(),
      }),
    ).toThrow(AuthorizationError);
  });
});
