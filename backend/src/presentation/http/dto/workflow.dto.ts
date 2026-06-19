import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

/** Comentario opcional que acompaña a la mayoría de las acciones de workflow. */
export class WorkflowComentarioDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comentario?: string;
}

/** Para acciones que exigen un motivo/observación. */
export class WorkflowMotivoDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  comentario!: string;
}

export class AsignarDto {
  @ApiProperty()
  @IsUUID()
  usuarioAsignadoId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comentario?: string;
}

export class DerivarDto {
  @ApiProperty()
  @IsUUID()
  areaDestinoId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comentario?: string;
}
