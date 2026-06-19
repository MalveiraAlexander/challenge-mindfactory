import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import TramiteFilters from '../TramiteFilters';

describe('TramiteFilters', () => {
  it('emits onChange with the typed text', () => {
    const onChange = vi.fn();
    renderWithProviders(
      <TramiteFilters value={{}} onChange={onChange} onApply={() => {}} onClear={() => {}} />,
    );
    const input = screen.getByTestId('filter-texto');
    fireEvent.change(input, { target: { value: 'licencia' } });
    expect(onChange).toHaveBeenCalledWith({ texto: 'licencia' });
  });

  it('calls onApply and onClear from the buttons', () => {
    const onApply = vi.fn();
    const onClear = vi.fn();
    renderWithProviders(
      <TramiteFilters value={{}} onChange={() => {}} onApply={onApply} onClear={onClear} />,
    );
    fireEvent.click(screen.getByTestId('filter-apply'));
    fireEvent.click(screen.getByTestId('filter-clear'));
    expect(onApply).toHaveBeenCalled();
    expect(onClear).toHaveBeenCalled();
  });
});
