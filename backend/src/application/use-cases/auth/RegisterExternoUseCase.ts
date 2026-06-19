import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_EXTERNO_REPOSITORY,
  UsuarioExternoRepository,
  MAGIC_TOKEN_REPOSITORY,
  MagicTokenRepository,
} from '../../../domain/repositories';
import {
  CLOCK,
  Clock,
  ID_GENERATOR,
  IdGenerator,
  MAILER,
  Mailer,
  PASSWORD_HASHER,
  PasswordHasher,
} from '../../ports';
import { EstadoExterno } from '../../../domain/shared/enums';
import { ConflictError } from '../../../domain/shared/errors';
import { buildMagicLinkEmail } from './magicLinkEmail';

export interface RegisterExternoCommand {
  nombre: string;
  email: string;
  documento: string;
  organizacion?: string;
  password?: string;
}

/**
 * Alta de usuario externo en estado PENDIENTE_VERIFICACION y envío de un magic link
 * que verifica el email y deja la sesión iniciada al consumirlo.
 */
@Injectable()
export class RegisterExternoUseCase {
  constructor(
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
    @Inject(MAGIC_TOKEN_REPOSITORY) private readonly magicTokens: MagicTokenRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
    private readonly ttlSeconds: number,
    private readonly baseUrl: string,
  ) {}

  async execute(cmd: RegisterExternoCommand): Promise<{ id: string }> {
    const email = cmd.email.trim().toLowerCase();
    const existing = await this.externos.findByEmail(email);
    if (existing) throw new ConflictError('Ya existe un usuario externo con ese email.');

    const passwordHash = cmd.password ? await this.hasher.hash(cmd.password) : null;

    const created = await this.externos.create({
      nombre: cmd.nombre,
      email,
      documento: cmd.documento,
      organizacion: cmd.organizacion ?? null,
      estado: EstadoExterno.PENDIENTE_VERIFICACION,
      passwordHash,
    });

    await this.issueAndSend(created.id, email, 'VERIFY');
    return { id: created.id };
  }

  private async issueAndSend(usuarioId: string, email: string, purpose: string): Promise<void> {
    const raw = this.ids.randomToken();
    const tokenHash = this.ids.hashToken(raw);
    const expiresAt = new Date(this.clock.now().getTime() + this.ttlSeconds * 1000);
    await this.magicTokens.create({ usuarioId, tokenHash, purpose, expiresAt });

    const link = `${this.baseUrl}?token=${raw}`;
    await this.mailer.send(buildMagicLinkEmail(email, link));
  }
}
