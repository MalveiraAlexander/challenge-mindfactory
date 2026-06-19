import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RegisterExternoUseCase } from '../../../application/use-cases/auth/RegisterExternoUseCase';
import { RequestMagicLinkUseCase } from '../../../application/use-cases/auth/RequestMagicLinkUseCase';
import { VerifyMagicLinkUseCase } from '../../../application/use-cases/auth/VerifyMagicLinkUseCase';
import { LoginExternoPasswordUseCase } from '../../../application/use-cases/auth/LoginExternoPasswordUseCase';
import { GetExternoMeUseCase } from '../../../application/use-cases/auth/GetExternoMeUseCase';
import { LoginInternoMockUseCase } from '../../../application/use-cases/auth/LoginInternoMockUseCase';
import { GetInternoMeUseCase } from '../../../application/use-cases/auth/GetInternoMeUseCase';
import {
  RegisterExternoDto,
  LoginExternoDto,
  VerifyMagicLinkDto,
  LoginInternoMockDto,
} from '../dto/auth.dto';
import { ExternalAuthGuard, InternalAuthGuard } from '../auth/guards';
import { CurrentExternalUser, CurrentInternalUser } from '../auth/decorators';
import { ExternalSession, InternalSession } from '../../../application/ports';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerExterno: RegisterExternoUseCase,
    private readonly requestMagic: RequestMagicLinkUseCase,
    private readonly verifyMagic: VerifyMagicLinkUseCase,
    private readonly loginPassword: LoginExternoPasswordUseCase,
    private readonly externoMe: GetExternoMeUseCase,
    private readonly loginInterno: LoginInternoMockUseCase,
    private readonly internoMe: GetInternoMeUseCase,
  ) {}

  // ───────────────────────────── Externos ───────────────────────────────────

  @Post('external/register')
  @ApiOperation({ summary: 'Registro externo (envía magic link de verificación).' })
  register(@Body() dto: RegisterExternoDto) {
    return this.registerExterno.execute(dto);
  }

  @Post('external/login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login externo: con password, o solicita magic link si se omite.' })
  async login(@Body() dto: LoginExternoDto) {
    if (dto.password) {
      return this.loginPassword.execute(dto.email, dto.password);
    }
    await this.requestMagic.execute(dto.email);
    return { magicLinkSent: true, message: 'Si el email existe, se envió un enlace de acceso.' };
  }

  @Post('external/magic/verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Consume el magic link y devuelve el JWT externo.' })
  verify(@Body() dto: VerifyMagicLinkDto) {
    return this.verifyMagic.execute(dto.token);
  }

  @Post('external/logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Logout externo (stateless: el cliente descarta el token).' })
  logout(): void {
    /* JWT stateless: no hay estado de sesión que invalidar en el server. */
  }

  @Get('me')
  @UseGuards(ExternalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil del usuario externo autenticado.' })
  me(@CurrentExternalUser() user: ExternalSession) {
    return this.externoMe.execute(user.usuarioId);
  }

  // ───────────────────────────── Internos ───────────────────────────────────

  @Post('internal/login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login interno MOCK (emula Entra ID). Devuelve JWT interno.' })
  internalLogin(@Body() dto: LoginInternoMockDto) {
    return this.loginInterno.execute(dto.email);
  }

  @Get('internal/me')
  @UseGuards(InternalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil del usuario interno autenticado.' })
  internalMe(@CurrentInternalUser() user: InternalSession) {
    return this.internoMe.execute(user.usuarioId);
  }
}
