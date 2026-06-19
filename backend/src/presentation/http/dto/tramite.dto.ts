import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsNotEmpty,
  IsUUID,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoTramite, OrigenTramite, Prioridad } from '../../../domain/shared/enums';

export class CreateTramiteDto {
  @ApiProperty()
  @IsUUID()
  tipoTramiteId!: string;

  @ApiProperty({ example: 'Solicitud de alta de proveedor' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  descripcion!: string;

  @ApiProperty({ enum: OrigenTramite })
  @IsEnum(OrigenTramite)
  origen!: OrigenTramite;

  @ApiPropertyOptional({ enum: Prioridad })
  @IsOptional()
  @IsEnum(Prioridad)
  prioridad?: Prioridad;

  @ApiPropertyOptional({ description: 'Área destino (Interno→Interno).' })
  @IsOptional()
  @IsUUID()
  areaDestinoId?: string;

  @ApiPropertyOptional({ description: 'Usuario externo vinculado (Interno→Externo).' })
  @IsOptional()
  @IsUUID()
  usuarioExternoId?: string;
}

export class UpdateTramiteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ enum: Prioridad })
  @IsOptional()
  @IsEnum(Prioridad)
  prioridad?: Prioridad;
}

export class ListTramitesQueryDto {
  @ApiPropertyOptional({ enum: EstadoTramite })
  @IsOptional()
  @IsEnum(EstadoTramite)
  estado?: EstadoTramite;

  @ApiPropertyOptional({ enum: OrigenTramite })
  @IsOptional()
  @IsEnum(OrigenTramite)
  origen?: OrigenTramite;

  @ApiPropertyOptional({ enum: Prioridad })
  @IsOptional()
  @IsEnum(Prioridad)
  prioridad?: Prioridad;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  areaActualId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  texto?: string;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsString()
  desde?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  hasta?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number;
}
