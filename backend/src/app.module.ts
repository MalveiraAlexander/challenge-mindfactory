import { Module, Provider } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

// Infra
import { PrismaService } from './infrastructure/prisma/PrismaService';
import { TramiteRepositoryPrisma } from './infrastructure/prisma/repositories/TramiteRepositoryPrisma';
import { AreaRepositoryPrisma } from './infrastructure/prisma/repositories/AreaRepositoryPrisma';
import { TipoTramiteRepositoryPrisma } from './infrastructure/prisma/repositories/TipoTramiteRepositoryPrisma';
import { UsuarioInternoRepositoryPrisma } from './infrastructure/prisma/repositories/UsuarioInternoRepositoryPrisma';
import { UsuarioExternoRepositoryPrisma } from './infrastructure/prisma/repositories/UsuarioExternoRepositoryPrisma';
import { MagicTokenRepositoryPrisma } from './infrastructure/prisma/repositories/MagicTokenRepositoryPrisma';
import { ComentarioRepositoryPrisma } from './infrastructure/prisma/repositories/ComentarioRepositoryPrisma';
import { DocumentoRepositoryPrisma } from './infrastructure/prisma/repositories/DocumentoRepositoryPrisma';
import { MovimientoRepositoryPrisma } from './infrastructure/prisma/repositories/MovimientoRepositoryPrisma';
import { DashboardRepositoryPrisma } from './infrastructure/prisma/repositories/DashboardRepositoryPrisma';
import { SystemClock } from './infrastructure/adapters/SystemClock';
import { CryptoIdGenerator } from './infrastructure/adapters/CryptoIdGenerator';
import { BcryptPasswordHasher } from './infrastructure/adapters/BcryptPasswordHasher';
import { JwtTokenService } from './infrastructure/adapters/JwtTokenService';
import { AppMailer } from './infrastructure/adapters/mailer';
import { LocalStorage } from './infrastructure/adapters/LocalStorage';

// Ports / repo tokens
import {
  CLOCK,
  ID_GENERATOR,
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  MAILER,
  STORAGE,
} from './application/ports';
import {
  TRAMITE_REPOSITORY,
  MOVIMIENTO_REPOSITORY,
  COMENTARIO_REPOSITORY,
  DOCUMENTO_REPOSITORY,
  TIPO_TRAMITE_REPOSITORY,
  AREA_REPOSITORY,
  USUARIO_INTERNO_REPOSITORY,
  USUARIO_EXTERNO_REPOSITORY,
  MAGIC_TOKEN_REPOSITORY,
  DASHBOARD_REPOSITORY,
} from './domain/repositories';

// Use cases
import { CreateTramiteUseCase } from './application/use-cases/tramites/CreateTramiteUseCase';
import { GetTramiteUseCase } from './application/use-cases/tramites/GetTramiteUseCase';
import { ListTramitesUseCase } from './application/use-cases/tramites/ListTramitesUseCase';
import { UpdateTramiteUseCase } from './application/use-cases/tramites/UpdateTramiteUseCase';
import { DeleteTramiteUseCase } from './application/use-cases/tramites/DeleteTramiteUseCase';
import { GetHistorialUseCase } from './application/use-cases/tramites/GetHistorialUseCase';
import { IngresarTramiteUseCase } from './application/use-cases/tramites/IngresarTramiteUseCase';
import { TomarTramiteUseCase } from './application/use-cases/tramites/TomarTramiteUseCase';
import { AsignarTramiteUseCase } from './application/use-cases/tramites/AsignarTramiteUseCase';
import { DerivarTramiteUseCase } from './application/use-cases/tramites/DerivarTramiteUseCase';
import { ObservarTramiteUseCase } from './application/use-cases/tramites/ObservarTramiteUseCase';
import { ResponderObservacionUseCase } from './application/use-cases/tramites/ResponderObservacionUseCase';
import { SolicitarIntervencionExternaUseCase } from './application/use-cases/tramites/SolicitarIntervencionExternaUseCase';
import { ResponderIntervencionExternaUseCase } from './application/use-cases/tramites/ResponderIntervencionExternaUseCase';
import { AprobarTramiteUseCase } from './application/use-cases/tramites/AprobarTramiteUseCase';
import { RechazarTramiteUseCase } from './application/use-cases/tramites/RechazarTramiteUseCase';
import { CancelarTramiteUseCase } from './application/use-cases/tramites/CancelarTramiteUseCase';
import { CerrarTramiteUseCase } from './application/use-cases/tramites/CerrarTramiteUseCase';
import { AddComentarioUseCase } from './application/use-cases/comentarios/AddComentarioUseCase';
import { ListComentariosUseCase } from './application/use-cases/comentarios/ListComentariosUseCase';
import { AddDocumentoUseCase } from './application/use-cases/documentos/AddDocumentoUseCase';
import { ListDocumentosUseCase } from './application/use-cases/documentos/ListDocumentosUseCase';
import { DownloadDocumentoUseCase } from './application/use-cases/documentos/DownloadDocumentoUseCase';
import { DeleteDocumentoUseCase } from './application/use-cases/documentos/DeleteDocumentoUseCase';
import { RegisterExternoUseCase } from './application/use-cases/auth/RegisterExternoUseCase';
import { RequestMagicLinkUseCase } from './application/use-cases/auth/RequestMagicLinkUseCase';
import { VerifyMagicLinkUseCase } from './application/use-cases/auth/VerifyMagicLinkUseCase';
import { LoginExternoPasswordUseCase } from './application/use-cases/auth/LoginExternoPasswordUseCase';
import { GetExternoMeUseCase } from './application/use-cases/auth/GetExternoMeUseCase';
import { LoginInternoMockUseCase } from './application/use-cases/auth/LoginInternoMockUseCase';
import { GetInternoMeUseCase } from './application/use-cases/auth/GetInternoMeUseCase';
import {
  ListAreasUseCase,
  CreateAreaUseCase,
  UpdateAreaUseCase,
} from './application/use-cases/config/AreaUseCases';
import {
  ListTiposTramiteUseCase,
  CreateTipoTramiteUseCase,
  UpdateTipoTramiteUseCase,
} from './application/use-cases/config/TipoTramiteUseCases';
import { GetDashboardUseCase } from './application/use-cases/dashboard/GetDashboardUseCase';
import { SearchUsuariosExternosUseCase } from './application/use-cases/usuarios/SearchUsuariosExternosUseCase';

// Presentation
import * as Controllers from './presentation/http/controllers';
import {
  InternalAuthGuard,
  ExternalAuthGuard,
  AnyAuthGuard,
  RolesGuard,
} from './presentation/http/auth/guards';

// Ports -> Adapters
const adapters: Provider[] = [
  PrismaService,
  { provide: CLOCK, useClass: SystemClock },
  { provide: ID_GENERATOR, useClass: CryptoIdGenerator },
  { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
  { provide: TOKEN_SERVICE, useClass: JwtTokenService },
  { provide: MAILER, useClass: AppMailer },
  { provide: STORAGE, useClass: LocalStorage },
];

// Repo tokens -> Prisma implementations
const repositories: Provider[] = [
  { provide: TRAMITE_REPOSITORY, useClass: TramiteRepositoryPrisma },
  { provide: MOVIMIENTO_REPOSITORY, useClass: MovimientoRepositoryPrisma },
  { provide: COMENTARIO_REPOSITORY, useClass: ComentarioRepositoryPrisma },
  { provide: DOCUMENTO_REPOSITORY, useClass: DocumentoRepositoryPrisma },
  { provide: TIPO_TRAMITE_REPOSITORY, useClass: TipoTramiteRepositoryPrisma },
  { provide: AREA_REPOSITORY, useClass: AreaRepositoryPrisma },
  { provide: USUARIO_INTERNO_REPOSITORY, useClass: UsuarioInternoRepositoryPrisma },
  { provide: USUARIO_EXTERNO_REPOSITORY, useClass: UsuarioExternoRepositoryPrisma },
  { provide: MAGIC_TOKEN_REPOSITORY, useClass: MagicTokenRepositoryPrisma },
  { provide: DASHBOARD_REPOSITORY, useClass: DashboardRepositoryPrisma },
];

const useCases: Provider[] = [
  CreateTramiteUseCase,
  GetTramiteUseCase,
  ListTramitesUseCase,
  UpdateTramiteUseCase,
  DeleteTramiteUseCase,
  GetHistorialUseCase,
  IngresarTramiteUseCase,
  TomarTramiteUseCase,
  AsignarTramiteUseCase,
  DerivarTramiteUseCase,
  ObservarTramiteUseCase,
  ResponderObservacionUseCase,
  SolicitarIntervencionExternaUseCase,
  ResponderIntervencionExternaUseCase,
  AprobarTramiteUseCase,
  RechazarTramiteUseCase,
  CancelarTramiteUseCase,
  CerrarTramiteUseCase,
  AddComentarioUseCase,
  ListComentariosUseCase,
  AddDocumentoUseCase,
  ListDocumentosUseCase,
  DownloadDocumentoUseCase,
  DeleteDocumentoUseCase,
  VerifyMagicLinkUseCase,
  LoginExternoPasswordUseCase,
  GetExternoMeUseCase,
  LoginInternoMockUseCase,
  GetInternoMeUseCase,
  ListAreasUseCase,
  CreateAreaUseCase,
  UpdateAreaUseCase,
  ListTiposTramiteUseCase,
  CreateTipoTramiteUseCase,
  UpdateTipoTramiteUseCase,
  GetDashboardUseCase,
  SearchUsuariosExternosUseCase,
];

// Use cases que necesitan parámetros de configuración (TTL y URL del magic link).
const authFactories: Provider[] = [
  {
    provide: RegisterExternoUseCase,
    useFactory: (externos, magic, hasher, mailer, clock, ids, config: ConfigService) =>
      new RegisterExternoUseCase(
        externos,
        magic,
        hasher,
        mailer,
        clock,
        ids,
        Number(config.get('MAGIC_LINK_EXPIRES_IN', 900)),
        config.get('MAGIC_LINK_BASE_URL', 'http://localhost:3000/externo/auth/magic'),
      ),
    inject: [
      USUARIO_EXTERNO_REPOSITORY,
      MAGIC_TOKEN_REPOSITORY,
      PASSWORD_HASHER,
      MAILER,
      CLOCK,
      ID_GENERATOR,
      ConfigService,
    ],
  },
  {
    provide: RequestMagicLinkUseCase,
    useFactory: (externos, magic, mailer, clock, ids, config: ConfigService) =>
      new RequestMagicLinkUseCase(
        externos,
        magic,
        mailer,
        clock,
        ids,
        Number(config.get('MAGIC_LINK_EXPIRES_IN', 900)),
        config.get('MAGIC_LINK_BASE_URL', 'http://localhost:3000/externo/auth/magic'),
      ),
    inject: [
      USUARIO_EXTERNO_REPOSITORY,
      MAGIC_TOKEN_REPOSITORY,
      MAILER,
      CLOCK,
      ID_GENERATOR,
      ConfigService,
    ],
  },
];

const guards: Provider[] = [InternalAuthGuard, ExternalAuthGuard, AnyAuthGuard, RolesGuard];

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), JwtModule.register({})],
  controllers: [
    Controllers.AuthController,
    Controllers.TramitesController,
    Controllers.ComentariosController,
    Controllers.DocumentosController,
    Controllers.ConfigController,
    Controllers.CatalogoController,
    Controllers.UsuariosExternosController,
    Controllers.DashboardController,
    Controllers.HealthController,
  ],
  providers: [...adapters, ...repositories, ...useCases, ...authFactories, ...guards],
})
export class AppModule {}
