import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_EXTERNO_REPOSITORY,
  UsuarioExternoRepository,
  MAGIC_TOKEN_REPOSITORY,
  MagicTokenRepository,
} from '../../../domain/repositories';
import { CLOCK, Clock, ID_GENERATOR, IdGenerator, MAILER, Mailer } from '../../ports';
import { EstadoExterno } from '../../../domain/shared/enums';
import { buildMagicLinkEmail } from './magicLinkEmail';

/**
 * Login passwordless: si el email corresponde a un usuario no bloqueado, emite un
 * magic link. Responde siempre 200 sin revelar si el email existe (anti-enumeración).
 */
@Injectable()
export class RequestMagicLinkUseCase {
  constructor(
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
    @Inject(MAGIC_TOKEN_REPOSITORY) private readonly magicTokens: MagicTokenRepository,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
    private readonly ttlSeconds: number,
    private readonly baseUrl: string,
  ) {}

  async execute(emailRaw: string): Promise<void> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.externos.findByEmail(email);
    if (!user || user.estado === EstadoExterno.BLOQUEADO) return; // silencioso

    const raw = this.ids.randomToken();
    const tokenHash = this.ids.hashToken(raw);
    const expiresAt = new Date(this.clock.now().getTime() + this.ttlSeconds * 1000);
    await this.magicTokens.create({ usuarioId: user.id, tokenHash, purpose: 'LOGIN', expiresAt });

    await this.mailer.send(buildMagicLinkEmail(email, `${this.baseUrl}?token=${raw}`));
  }
}
