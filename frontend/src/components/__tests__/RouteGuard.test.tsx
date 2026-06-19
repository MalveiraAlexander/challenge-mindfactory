import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor, render } from '@testing-library/react';
import { AuthProvider } from '@/context/AuthContext';
import { SnackbarProvider } from '@/context/SnackbarContext';
import RouteGuard from '../RouteGuard';
import { setToken, setStoredUser } from '@/lib/storage';

const { replaceMock } = (globalThis as Record<string, unknown>).__nextRouterMocks as {
  pushMock: ReturnType<typeof vi.fn>;
  replaceMock: ReturnType<typeof vi.fn>;
};

function renderGuard(portal: 'internal' | 'external') {
  return render(
    <AuthProvider>
      <SnackbarProvider>
        <RouteGuard portal={portal}>
          <div data-testid="protected">contenido protegido</div>
        </RouteGuard>
      </SnackbarProvider>
    </AuthProvider>,
  );
}

describe('RouteGuard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    replaceMock.mockClear();
  });

  it('redirects to the internal login when no internal session exists', async () => {
    renderGuard('internal');
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/interno/login');
    });
    expect(screen.queryByTestId('protected')).not.toBeInTheDocument();
  });

  it('renders the protected content when an internal session exists', async () => {
    setToken('internal', 'tok');
    setStoredUser('internal', {
      id: 'u1',
      nombre: 'Admin',
      email: 'admin@org.com',
      rol: 'ADMIN',
    });
    renderGuard('internal');
    await waitFor(() => {
      expect(screen.getByTestId('protected')).toBeInTheDocument();
    });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('redirects external routes to the external login without an external session', async () => {
    renderGuard('external');
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/externo/login');
    });
  });
});
