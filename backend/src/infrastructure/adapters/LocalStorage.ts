import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join, resolve } from 'path';
import { randomUUID } from 'crypto';
import { Storage, StoredFile } from '../../application/ports';
import { NotFoundError } from '../../domain/shared/errors';

/** Almacenamiento de adjuntos en disco local. Sustituible por S3/MinIO (bonus). */
@Injectable()
export class LocalStorage implements Storage {
  private readonly baseDir: string;

  constructor(config: ConfigService) {
    this.baseDir = resolve(process.cwd(), config.get('STORAGE_LOCAL_DIR', './tmp/uploads'));
  }

  async save(input: { filename: string; mimeType: string; content: Buffer }): Promise<StoredFile> {
    await fs.mkdir(this.baseDir, { recursive: true });
    const key = `${randomUUID()}-${input.filename.replace(/[^a-z0-9._-]/gi, '_')}`;
    await fs.writeFile(join(this.baseDir, key), input.content);
    return { storageKey: key, size: input.content.length };
  }

  async read(storageKey: string): Promise<Buffer> {
    try {
      return await fs.readFile(join(this.baseDir, storageKey));
    } catch {
      throw new NotFoundError('Archivo', storageKey);
    }
  }

  async remove(storageKey: string): Promise<void> {
    await fs.rm(join(this.baseDir, storageKey), { force: true });
  }
}
