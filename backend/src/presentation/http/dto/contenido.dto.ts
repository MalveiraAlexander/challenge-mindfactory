import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { VisibilidadComentario } from '../../../domain/shared/enums';

export class CreateComentarioDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  mensaje!: string;

  @ApiPropertyOptional({ enum: VisibilidadComentario, default: VisibilidadComentario.TODOS })
  @IsOptional()
  @IsEnum(VisibilidadComentario)
  visibilidad?: VisibilidadComentario;
}

/**
 * Subida de documento como base64 en JSON (simple y testeable sin multipart).
 * En producción se reemplaza por multipart/form-data con stream a S3 (ver docs).
 */
export class CreateDocumentoDto {
  @ApiProperty({ example: 'contrato.pdf' })
  @IsString()
  @IsNotEmpty()
  nombreArchivo!: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @ApiProperty({ description: 'Contenido del archivo en base64.' })
  @IsBase64()
  contentBase64!: string;

  @ApiPropertyOptional({ enum: VisibilidadComentario, default: VisibilidadComentario.TODOS })
  @IsOptional()
  @IsEnum(VisibilidadComentario)
  visibilidad?: VisibilidadComentario;
}
