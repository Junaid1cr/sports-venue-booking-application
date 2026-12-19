import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './pagination';

describe('Pagination', () => {
  it('renders nothing when there is a single page', () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onPage={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('marks the current page and disables Previous on the first page', () => {
    render(<Pagination page={1} totalPages={3} onPage={() => {}} />);
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  });

  it('calls onPage with the clicked page number', async () => {
    const user = userEvent.setup();
    const onPage = vi.fn();
    render(<Pagination page={1} totalPages={3} onPage={onPage} />);

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(onPage).toHaveBeenCalledWith(2);
  });

  it('collapses long ranges with an ellipsis', () => {
    render(<Pagination page={1} totalPages={20} onPage={() => {}} />);
    expect(screen.getByText('…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '20' })).toBeInTheDocument();
  });
});
