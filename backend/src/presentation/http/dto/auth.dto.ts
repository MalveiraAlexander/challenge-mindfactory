import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterExternoDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 'juan@empresa.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '30123456' })
  @IsString()
  @IsNotEmpty()
  documento!: string;

  @ApiPropertyOptional({ example: 'Proveedora SA' })
  @IsOptional()
  @IsString()
  organizacion?: string;

  @ApiPropertyOptional({
    example: 'secret123',
    minLength: 8,
    description: 'Opcional: habilita login por contraseña además del magic link.',
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}

export class LoginExternoDto {
  @ApiProperty({ example: 'juan@empresa.com' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ description: 'Si se omite, se envía un magic link al email.' })
  @IsOptional()
  @IsString()
  password?: string;
}

export class VerifyMagicLinkDto {
  @ApiProperty({ description: 'Token recibido en el magic link.' })
  @IsString()
  @IsNotEmpty()
  token!: string;
}

export class LoginInternoMockDto {
  @ApiProperty({
    example: 'admin@org.com',
    description: 'Email corporativo (emula el claim preferred_username de Entra ID).',
  })
  @IsEmail()
  email!: string;
}
