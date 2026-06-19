import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import TramiteTable from '../TramiteTable';
import { makeTramite } from '@/test/fixtures';

describe('TramiteTable', () => {
  it('renders a row per trámite and highlights vencidos SLA', () => {
    const items = [
      makeTramite({ id: 't1', numero: 'TR-1' }),
      makeTramite({ id: 't2', numero: 'TR-2', slaVencido: true }),
    ];
    renderWithProviders(
      <TramiteTable
        items={items}
        total={2}
        page={0}
        pageSize={10}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        onRowClick={() => {}}
      />,
    );
    expect(screen.getAllByTestId('tramite-row')).toHaveLength(2);
    expect(screen.getByText('TR-1')).toBeInTheDocument();
    expect(screen.getByTestId('sla-vencido')).toBeInTheDocument();
  });

  it('calls onRowClick with the trámite when a row is clicked', () => {
    const onRowClick = vi.fn();
    const t = makeTramite({ id: 'abc', numero: 'TR-9' });
    renderWithProviders(
      <TramiteTable
        items={[t]}
        total={1}
        page={0}
        pageSize={10}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        onRowClick={onRowClick}
      />,
    );
    fireEvent.click(screen.getByText('TR-9'));
    expect(onRowClick).toHaveBeenCalledWith(t);
  });

  it('shows an empty state when there are no items', () => {
    renderWithProviders(
      <TramiteTable
        items={[]}
        total={0}
        page={0}
        pageSize={10}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        onRowClick={() => {}}
      />,
    );
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
  });
});
