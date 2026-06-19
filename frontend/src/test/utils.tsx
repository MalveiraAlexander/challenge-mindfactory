import { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { internalTheme } from '@/theme/themes';
import { SnackbarProvider } from '@/context/SnackbarContext';

export function renderWithProviders(ui: ReactNode) {
  return render(
    <ThemeProvider theme={internalTheme}>
      <SnackbarProvider>{ui}</SnackbarProvider>
    </ThemeProvider>,
  );
}
