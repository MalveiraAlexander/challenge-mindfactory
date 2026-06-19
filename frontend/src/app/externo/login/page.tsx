'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  TextField,
  Typography,
  Alert,
  Link as MuiLink,
} from '@mui/material';
import { useAuth } from '@/context/AuthContext';
import { useSnackbar } from '@/context/SnackbarContext';
import { externalLogin } from '@/lib/services';
import { HttpError } from '@/lib/apiClient';

const schema = Yup.object({
  email: Yup.string().email('Email inválido').required('El email es obligatorio'),
  password: Yup.string(),
});

export default function ExternoLoginPage() {
  const router = useRouter();
  const { loginExternal, externalUser, hydrated } = useAuth();
  const snackbar = useSnackbar();
  const [magicSent, setMagicSent] = useState(false);

  useEffect(() => {
    if (hydrated && externalUser) router.replace('/externo/tramites');
  }, [hydrated, externalUser, router]);

  const formik = useFormik({
    initialValues: { email: '', password: '' },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      setMagicSent(false);
      try {
        const res = await externalLogin(values.email, values.password || undefined);
        if (res.accessToken && res.usuario) {
          loginExternal(res.accessToken, res.usuario);
          snackbar.success(`Bienvenido, ${res.usuario.nombre}`);
          router.push('/externo/tramites');
        } else if (res.magicLinkSent) {
          setMagicSent(true);
          snackbar.info('Enlace mágico enviado a tu email');
        }
      } catch (err) {
        if (err instanceof HttpError) {
          if (err.fieldErrors?.email) helpers.setFieldError('email', err.fieldErrors.email);
          if (err.fieldErrors?.password)
            helpers.setFieldError('password', err.fieldErrors.password);
          snackbar.error(err.message);
        } else {
          snackbar.error('Error inesperado');
        }
      }
    },
  });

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
        <Card className="animate__animated animate__fadeInUp animate__faster">
          <CardContent>
            <Typography variant="h5" fontWeight={700} gutterBottom>
              Portal Externo
            </Typography>
            <Typography color="text.secondary" gutterBottom>
              Ingresá con tu contraseña, o dejala vacía para recibir un enlace mágico.
            </Typography>

            {magicSent && (
              <Alert
                severity="success"
                sx={{ my: 2 }}
                data-testid="magic-sent"
                className="animate__animated animate__fadeIn"
              >
                Te enviamos un enlace de acceso a tu correo. Abrí el enlace para continuar.
              </Alert>
            )}

            <form onSubmit={formik.handleSubmit} noValidate>
              <TextField
                fullWidth
                margin="normal"
                id="email"
                name="email"
                label="Email"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.email && Boolean(formik.errors.email)}
                helperText={formik.touched.email && formik.errors.email}
                inputProps={{ 'data-testid': 'email-input' }}
              />
              <TextField
                fullWidth
                margin="normal"
                id="password"
                name="password"
                type="password"
                label="Contraseña (opcional)"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.password && Boolean(formik.errors.password)}
                helperText={
                  (formik.touched.password && formik.errors.password) ||
                  'Sin contraseña enviaremos un enlace mágico.'
                }
                inputProps={{ 'data-testid': 'password-input' }}
              />
              <Button
                type="submit"
                variant="contained"
                color="secondary"
                fullWidth
                size="large"
                sx={{ mt: 2 }}
                disabled={formik.isSubmitting}
                data-testid="login-submit"
              >
                {formik.values.password ? 'Ingresar' : 'Enviar enlace mágico'}
              </Button>
            </form>
            <Typography variant="body2" sx={{ mt: 3 }}>
              ¿No tenés cuenta?{' '}
              <MuiLink component={Link} href="/externo/registro" data-testid="link-registro">
                Registrate
              </MuiLink>
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
              Prueba: juan@empresa.com / externo123 · o maria@externa.com (passwordless)
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
