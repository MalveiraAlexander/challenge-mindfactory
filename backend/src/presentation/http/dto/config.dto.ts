import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateAreaDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 'LEGAL' })
  @IsString()
  @IsNotEmpty()
  codigo!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

export class UpdateAreaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

export class CreateTipoTramiteDto {
  @ApiProperty({ example: 'ALTA_PROVEEDOR' })
  @IsString()
  @IsNotEmpty()
  codigo!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  requiereExterno?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  permiteInicioExterno?: boolean;

  @ApiProperty({ example: 48 })
  @IsInt()
  @Min(1)
  slaHoras!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  areaInicialId?: string;
}

export class UpdateTipoTramiteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  requiereExterno?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  permiteInicioExterno?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  slaHoras?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  areaInicialId?: string;
}
