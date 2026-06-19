'use client';

import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import PersonIcon from '@mui/icons-material/Person';
import ThemeRegistry from '@/theme/ThemeRegistry';
import { landingTheme } from '@/theme/themes';

export default function LandingPage() {
  const router = useRouter();
  return (
    <ThemeRegistry theme={landingTheme}>
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #263238 0%, #37474f 50%, #00695c 100%)',
        }}
      >
        <Container maxWidth="md">
          <Typography variant="h3" color="white" fontWeight={800} gutterBottom>
            BPM · Trámites de Oficina
          </Typography>
          <Typography variant="h6" color="rgba(255,255,255,0.8)" sx={{ mb: 5 }}>
            Plataforma de gestión de trámites internos y externos.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
            <Card sx={{ flex: 1 }} className="animate__animated animate__fadeInUp animate__faster">
              <CardContent>
                <BusinessIcon color="primary" sx={{ fontSize: 48 }} />
                <Typography variant="h5" fontWeight={700}>
                  Portal Interno
                </Typography>
                <Typography color="text.secondary">
                  Mesa de entrada, operadores y supervisores. Acceso con cuenta institucional.
                </Typography>
              </CardContent>
              <CardActions>
                <Button
                  variant="contained"
                  onClick={() => router.push('/interno/login')}
                  data-testid="go-interno"
                >
                  Ingresar al portal interno
                </Button>
              </CardActions>
            </Card>
            <Card
              sx={{ flex: 1 }}
              className="animate__animated animate__fadeInUp animate__faster"
              style={{ animationDelay: '120ms' }}
            >
              <CardContent>
                <PersonIcon color="secondary" sx={{ fontSize: 48 }} />
                <Typography variant="h5" fontWeight={700}>
                  Portal Externo
                </Typography>
                <Typography color="text.secondary">
                  Ciudadanos y organizaciones. Acceso con magic link o contraseña.
                </Typography>
              </CardContent>
              <CardActions>
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={() => router.push('/externo/login')}
                  data-testid="go-externo"
                >
                  Ingresar al portal externo
                </Button>
              </CardActions>
            </Card>
          </Stack>
        </Container>
      </Box>
    </ThemeRegistry>
  );
}
