import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  it('shows the title and description and fires onConfirm when confirmed', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete this slot?"
        description="The 08:00–09:00 slot will be removed."
        confirmLabel="Delete slot"
        destructive
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('Delete this slot?')).toBeInTheDocument();
    expect(
      screen.getByText('The 08:00–09:00 slot will be removed.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete slot' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('disables both buttons and shows the loading label while loading', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete this slot?"
        confirmLabel="Delete slot"
        loadingLabel="Deleting…"
        loading
        onConfirm={() => {}}
      />,
    );

    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});
