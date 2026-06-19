import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import WorkflowActions from '../WorkflowActions';
import { makeTramite } from '@/test/fixtures';

describe('WorkflowActions', () => {
  it('renders the buttons available for the estado and confirms an action', async () => {
    const onAction = vi.fn().mockResolvedValue(undefined);
    const tramite = makeTramite({ estado: 'EN_REVISION' });
    renderWithProviders(
      <WorkflowActions portal="internal" tramite={tramite} onAction={onAction} />,
    );

    // EN_REVISION exposes "aprobar".
    const aprobar = screen.getByTestId('action-aprobar');
    expect(aprobar).toBeInTheDocument();
    fireEvent.click(aprobar);

    // Confirm dialog appears.
    const confirm = await screen.findByTestId('confirm-button');
    fireEvent.click(confirm);

    await waitFor(() => {
      expect(onAction).toHaveBeenCalledTimes(1);
    });
    expect(onAction.mock.calls[0][0].action).toBe('aprobar');
  });

  it('renders nothing for a terminal estado', () => {
    const onAction = vi.fn();
    const tramite = makeTramite({ estado: 'CERRADO' });
    const { container } = renderWithProviders(
      <WorkflowActions portal="external" tramite={tramite} onAction={onAction} />,
    );
    expect(container.querySelector('[data-testid="workflow-actions"]')).toBeNull();
  });

  it('shows the responder-observacion action for an external user when OBSERVADO', () => {
    const onAction = vi.fn();
    const tramite = makeTramite({ estado: 'OBSERVADO' });
    renderWithProviders(
      <WorkflowActions portal="external" tramite={tramite} onAction={onAction} />,
    );
    expect(screen.getByTestId('action-responder-observacion')).toBeInTheDocument();
  });
});
