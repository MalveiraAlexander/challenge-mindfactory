import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import EstadoBadge from '../EstadoBadge';
import PrioridadBadge from '../PrioridadBadge';

describe('Badges', () => {
  it('renders a human-friendly estado label', () => {
    renderWithProviders(<EstadoBadge estado="EN_REVISION" />);
    expect(screen.getByText('En Revision')).toBeInTheDocument();
  });

  it('renders a prioridad label', () => {
    renderWithProviders(<PrioridadBadge prioridad="URGENTE" />);
    expect(screen.getByText('Urgente')).toBeInTheDocument();
  });
});
