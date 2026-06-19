import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';
import * as nodemailer from 'nodemailer';
import { Mailer } from '../../application/ports';

/**
 * Mailer de desarrollo: en lugar de enviar, escribe el correo a backend/tmp/mail
 * y loguea el enlace, de modo que el magic link se puede probar sin SMTP real.
 * Si MAIL_TRANSPORT=smtp y hay credenciales, usa nodemailer real (bonus).
 */
@Injectable()
export class AppMailer implements Mailer {
  private readonly logger = new Logger('Mailer');
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    if (this.config.get('MAIL_TRANSPORT') === 'smtp' && host) {
      const port = Number(this.config.get('SMTP_PORT', 587));
      const user = this.config.get<string>('SMTP_USER');
      const pass = this.config.get<string>('SMTP_PASS');
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465, // 465 = TLS implícito; 587/1025 = STARTTLS/plano.
        // Mailpit y otros relays de dev no requieren auth: solo se envía si hay usuario.
        auth: user ? { user, pass } : undefined,
      });
    }
  }

  async send(input: { to: string; subject: string; html: string; text?: string }): Promise<void> {
    const from = this.config.get('MAIL_FROM', 'no-reply@bpm-tramites.local');

    if (this.transporter) {
      await this.transporter.sendMail({ from, ...input });
      return;
    }

    // Modo dev: persistir y loguear.
    const dir = join(process.cwd(), 'tmp', 'mail');
    await fs.mkdir(dir, { recursive: true });
    const file = join(dir, `${Date.now()}-${input.to.replace(/[^a-z0-9]/gi, '_')}.html`);
    await fs.writeFile(file, `<!-- to: ${input.to} | subject: ${input.subject} -->\n${input.html}`);

    const link = /href="([^"]+)"/.exec(input.html)?.[1];
    this.logger.log(`📧 [DEV] Mail para ${input.to} — "${input.subject}". Guardado en ${file}`);
    if (link) this.logger.log(`🔗 [DEV] Enlace: ${link}`);
  }
}
