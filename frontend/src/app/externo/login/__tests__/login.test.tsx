import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { externalTheme } from '@/theme/themes';
import { SnackbarProvider } from '@/context/SnackbarContext';
import { AuthProvider } from '@/context/AuthContext';
import { render } from '@testing-library/react';
import ExternoLoginPage from '../page';
import * as services from '@/lib/services';

vi.mock('@/lib/services');

function renderPage() {
  return render(
    <ThemeProvider theme={externalTheme}>
      <AuthProvider>
        <SnackbarProvider>
          <ExternoLoginPage />
        </SnackbarProvider>
      </AuthProvider>
    </ThemeProvider>,
  );
}

describe('External login form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('renders email and password fields', () => {
    renderPage();
    expect(screen.getByTestId('email-input')).toBeInTheDocument();
    expect(screen.getByTestId('password-input')).toBeInTheDocument();
  });

  it('shows a validation error for an invalid email', async () => {
    renderPage();
    const email = screen.getByTestId('email-input');
    fireEvent.change(email, { target: { value: 'not-an-email' } });
    fireEvent.blur(email);
    fireEvent.click(screen.getByTestId('login-submit'));
    await waitFor(() => {
      expect(screen.getByText('Email inválido')).toBeInTheDocument();
    });
    expect(services.externalLogin).not.toHaveBeenCalled();
  });

  it('shows the magic link message when login returns magicLinkSent', async () => {
    vi.mocked(services.externalLogin).mockResolvedValue({ magicLinkSent: true });
    renderPage();
    fireEvent.change(screen.getByTestId('email-input'), {
      target: { value: 'maria@externa.com' },
    });
    fireEvent.click(screen.getByTestId('login-submit'));
    await waitFor(() => {
      expect(screen.getByTestId('magic-sent')).toBeInTheDocument();
    });
    expect(services.externalLogin).toHaveBeenCalledWith('maria@externa.com', undefined);
  });
});
