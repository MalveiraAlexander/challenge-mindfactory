'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  Stack,
  Chip,
} from '@mui/material';
import { useAuth } from '@/context/AuthContext';
import { useSnackbar } from '@/context/SnackbarContext';
import { internalLogin } from '@/lib/services';
import { HttpError } from '@/lib/apiClient';

const SEED = [
  'admin@org.com',
  'mesa@org.com',
  'operador@org.com',
  'supervisor@org.com',
  'auditor@org.com',
];

const schema = Yup.object({
  email: Yup.string().email('Email inválido').required('El email es obligatorio'),
});

export default function InternoLoginPage() {
  const router = useRouter();
  const { loginInternal, internalUser, hydrated } = useAuth();
  const snackbar = useSnackbar();

  useEffect(() => {
    if (hydrated && internalUser) router.replace('/interno');
  }, [hydrated, internalUser, router]);

  const formik = useFormik({
    initialValues: { email: '' },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      try {
        const res = await internalLogin(values.email);
        loginInternal(res.accessToken, res.usuario);
        snackbar.success(`Bienvenido, ${res.usuario.nombre}`);
        router.push('/interno');
      } catch (err) {
        if (err instanceof HttpError) {
          if (err.fieldErrors?.email) helpers.setFieldError('email', err.fieldErrors.email);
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
              Portal Interno
            </Typography>
            <Typography color="text.secondary" gutterBottom>
              Acceso institucional (mock Entra ID). Ingresá tu email.
            </Typography>
            <form onSubmit={formik.handleSubmit} noValidate>
              <TextField
                fullWidth
                margin="normal"
                id="email"
                name="email"
                label="Email institucional"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.email && Boolean(formik.errors.email)}
                helperText={formik.touched.email && formik.errors.email}
                inputProps={{ 'data-testid': 'email-input' }}
              />
              <Button
                type="submit"
                variant="contained"
                fullWidth
                size="large"
                sx={{ mt: 2 }}
                disabled={formik.isSubmitting}
                data-testid="login-submit"
              >
                Ingresar
              </Button>
            </form>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 3, display: 'block' }}>
              Cuentas de prueba:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
              {SEED.map((e) => (
                <Chip
                  key={e}
                  label={e}
                  size="small"
                  onClick={() => formik.setFieldValue('email', e)}
                />
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
