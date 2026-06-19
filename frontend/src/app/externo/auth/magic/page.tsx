'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Card, CardContent, Container, Typography, Button } from '@mui/material';
import { useAuth } from '@/context/AuthContext';
import { useSnackbar } from '@/context/SnackbarContext';
import { externalMagicVerify } from '@/lib/services';
import { HttpError } from '@/lib/apiClient';
import { LoadingState } from '@/components/StateViews';

function MagicConsumer() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token');
  const { loginExternal } = useAuth();
  const snackbar = useSnackbar();
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setStatus('error');
      return;
    }
    externalMagicVerify(token)
      .then((res) => {
        loginExternal(res.accessToken, res.usuario);
        snackbar.success('Sesión iniciada');
        router.replace('/externo/tramites');
      })
      .catch((err) => {
        setStatus('error');
        snackbar.error(err instanceof HttpError ? err.message : 'Enlace inválido o expirado');
      });
  }, [token, loginExternal, router, snackbar]);

  if (status === 'loading') {
    return <LoadingState label="Verificando enlace mágico…" />;
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          No pudimos validar el enlace
        </Typography>
        <Typography color="text.secondary" gutterBottom>
          El enlace puede haber expirado o ser inválido. Solicitá uno nuevo desde el login.
        </Typography>
        <Button variant="contained" color="secondary" onClick={() => router.push('/externo/login')}>
          Volver al login
        </Button>
      </CardContent>
    </Card>
  );
}

export default function MagicPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        bgcolor: 'background.default',
      }}
    >
      <Container maxWidth="sm">
        <Suspense fallback={<LoadingState label="Cargando…" />}>
          <MagicConsumer />
        </Suspense>
      </Container>
    </Box>
  );
}
