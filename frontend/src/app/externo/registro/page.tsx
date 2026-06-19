'use client';

import { useState } from 'react';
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
import { useSnackbar } from '@/context/SnackbarContext';
import { externalRegister } from '@/lib/services';
import { HttpError } from '@/lib/apiClient';

const schema = Yup.object({
  nombre: Yup.string().required('El nombre es obligatorio'),
  email: Yup.string().email('Email inválido').required('El email es obligatorio'),
  documento: Yup.string().required('El documento es obligatorio'),
  organizacion: Yup.string(),
  password: Yup.string().min(6, 'Mínimo 6 caracteres'),
});

export default function ExternoRegistroPage() {
  const router = useRouter();
  const snackbar = useSnackbar();
  const [done, setDone] = useState(false);

  const formik = useFormik({
    initialValues: { nombre: '', email: '', documento: '', organizacion: '', password: '' },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      try {
        await externalRegister({
          nombre: values.nombre,
          email: values.email,
          documento: values.documento,
          organizacion: values.organizacion || undefined,
          password: values.password || undefined,
        });
        setDone(true);
        snackbar.success('Registro exitoso. Revisá tu correo para verificar.');
      } catch (err) {
        if (err instanceof HttpError) {
          if (err.fieldErrors) {
            Object.entries(err.fieldErrors).forEach(([k, v]) =>
              helpers.setFieldError(k, String(v)),
            );
          }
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
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Card className="animate__animated animate__fadeInUp animate__faster">
          <CardContent>
            <Typography variant="h5" fontWeight={700} gutterBottom>
              Crear cuenta externa
            </Typography>
            {done ? (
              <Alert
                severity="success"
                data-testid="registro-done"
                className="animate__animated animate__fadeIn"
              >
                Tu cuenta fue creada. Te enviamos un enlace de verificación por correo.{' '}
                <MuiLink component={Link} href="/externo/login">
                  Ir al login
                </MuiLink>
                .
              </Alert>
            ) : (
              <form onSubmit={formik.handleSubmit} noValidate>
                <TextField
                  fullWidth
                  margin="normal"
                  name="nombre"
                  label="Nombre completo"
                  value={formik.values.nombre}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.nombre && Boolean(formik.errors.nombre)}
                  helperText={formik.touched.nombre && formik.errors.nombre}
                  inputProps={{ 'data-testid': 'nombre-input' }}
                />
                <TextField
                  fullWidth
                  margin="normal"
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
                  name="documento"
                  label="Documento"
                  value={formik.values.documento}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.documento && Boolean(formik.errors.documento)}
                  helperText={formik.touched.documento && formik.errors.documento}
                  inputProps={{ 'data-testid': 'documento-input' }}
                />
                <TextField
                  fullWidth
                  margin="normal"
                  name="organizacion"
                  label="Organización (opcional)"
                  value={formik.values.organizacion}
                  onChange={formik.handleChange}
                />
                <TextField
                  fullWidth
                  margin="normal"
                  name="password"
                  type="password"
                  label="Contraseña (opcional)"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.password && Boolean(formik.errors.password)}
                  helperText={
                    (formik.touched.password && formik.errors.password) ||
                    'Si no la definís, usarás enlaces mágicos para ingresar.'
                  }
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  fullWidth
                  size="large"
                  sx={{ mt: 2 }}
                  disabled={formik.isSubmitting}
                  data-testid="registro-submit"
                >
                  Registrarme
                </Button>
              </form>
            )}
            <Typography variant="body2" sx={{ mt: 3 }}>
              ¿Ya tenés cuenta?{' '}
              <MuiLink component={Link} href="/externo/login">
                Iniciá sesión
              </MuiLink>
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
