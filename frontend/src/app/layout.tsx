import type { Metadata } from 'next';
import 'animate.css';
import Providers from './providers';

export const metadata: Metadata = {
  title: 'BPM Trámites de Oficina',
  description: 'Plataforma de gestión de trámites internos y externos',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0 }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
