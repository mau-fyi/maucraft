import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WORLDS_BY_ID } from '../config/worlds';
import { getWorldCatalog } from '../data/catalogs';
import { LecternBookDialog } from './LecternBookDialog';

describe('LecternBookDialog', () => {
  it('pages through the Minecraft written book setup guide and closes via Done or Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <LecternBookDialog
        world={WORLDS_BY_ID.gaia}
        catalog={getWorldCatalog('gaia')}
        onClose={onClose}
      />,
    );

    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 1 of 3');
    expect(screen.getByTestId('lectern-book-page').className).toContain('h-[430px]');
    expect(screen.getByTestId('lectern-book-page')).toHaveTextContent('Minecraft 1.21.4');
    expect(screen.getByTestId('book-prev-page')).toBeDisabled();
    expect(screen.getByTestId('book-next-page').querySelector('svg')).toBeInTheDocument();

    await user.click(screen.getByTestId('book-next-page'));
    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 2 of 3');
    expect(screen.getByTestId('lectern-book-page')).toHaveTextContent('MauCraft - Gaia');

    await user.click(screen.getByTestId('book-next-page'));
    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 3 of 3');
    expect(screen.getByTestId('lectern-book-page')).not.toHaveTextContent(/proxy/i);
    expect(screen.getByTestId('book-next-page')).toBeDisabled();

    await user.click(screen.getByTestId('book-prev-page'));
    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 2 of 3');

    await user.click(screen.getByTestId('station-close-button'));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
