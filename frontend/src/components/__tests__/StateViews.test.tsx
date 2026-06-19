import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import { ErrorState, LoadingState, EmptyState } from '../StateViews';

describe('State views (error / loading / empty rendering)', () => {
  it('renders an error message and a retry button', () => {
    const onRetry = vi.fn();
    renderWithProviders(<ErrorState message="Algo falló" onRetry={onRetry} />);
    expect(screen.getByTestId('error-state')).toHaveTextContent('Algo falló');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('renders the loading state', () => {
    renderWithProviders(<LoadingState />);
    expect(screen.getByTestId('loading-state')).toBeInTheDocument();
  });

  it('renders the empty state with a custom message', () => {
    renderWithProviders(<EmptyState message="Nada por aquí" />);
    expect(screen.getByTestId('empty-state')).toHaveTextContent('Nada por aquí');
  });
});
