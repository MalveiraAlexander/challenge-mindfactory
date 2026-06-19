/** Plantilla simple del correo de magic link (compartida por registro y login). */
export function buildMagicLinkEmail(
  to: string,
  link: string,
): { to: string; subject: string; html: string; text: string } {
  return {
    to,
    subject: 'Acceso a BPM Trámites',
    text: `Ingresá con este enlace (válido por tiempo limitado): ${link}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2>BPM Trámites de Oficina</h2>
        <p>Hacé clic en el siguiente botón para iniciar sesión. El enlace es de un solo uso.</p>
        <p style="text-align:center; margin: 24px 0;">
          <a href="${link}" style="background:#1976d2;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
            Iniciar sesión
          </a>
        </p>
        <p style="color:#777;font-size:12px;">Si no solicitaste este acceso, ignorá este correo.</p>
      </div>`,
  };
}
