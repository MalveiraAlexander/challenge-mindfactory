'use client';

import { ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AppBar, Toolbar, Typography, Button, Box, Container, Stack, Chip } from '@mui/material';
import { useAuth } from '@/context/AuthContext';

interface NavItem {
  label: string;
  href: string;
}

interface Props {
  portal: 'internal' | 'external';
  title: string;
  nav: NavItem[];
  children: ReactNode;
}

export default function PortalShell({ portal, title, nav, children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { internalUser, externalUser, logoutInternal, logoutExternal } = useAuth();
  const user = portal === 'internal' ? internalUser : externalUser;

  const handleLogout = () => {
    if (portal === 'internal') {
      logoutInternal();
      router.push('/interno/login');
    } else {
      logoutExternal();
      router.push('/externo/login');
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" color="primary" enableColorOnDark>
        <Toolbar>
          <Typography variant="h6" sx={{ fontWeight: 700, mr: 3 }}>
            {title}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexGrow: 1 }}>
            {nav.map((n) => {
              const active =
                pathname === n.href ||
                (n.href !== '/interno' && n.href !== '/externo' && pathname?.startsWith(n.href));
              return (
                <Button
                  key={n.href}
                  color="inherit"
                  onClick={() => router.push(n.href)}
                  sx={{
                    fontWeight: active ? 700 : 400,
                    textDecoration: active ? 'underline' : 'none',
                  }}
                >
                  {n.label}
                </Button>
              );
            })}
          </Stack>
          {user && (
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Chip
                label={
                  portal === 'internal'
                    ? `${user.nombre} · ${(internalUser?.rol ?? '').toString()}`
                    : user.nombre
                }
                color="default"
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'inherit' }}
              />
              <Button color="inherit" variant="outlined" size="small" onClick={handleLogout}>
                Salir
              </Button>
            </Stack>
          )}
        </Toolbar>
      </AppBar>
      {/* key=pathname re-monta el contenedor en cada navegación para re-disparar la animación. */}
      <Container
        key={pathname}
        maxWidth="xl"
        sx={{ py: 4 }}
        className="animate__animated animate__fadeIn animate__faster"
      >
        {children}
      </Container>
    </Box>
  );
}
