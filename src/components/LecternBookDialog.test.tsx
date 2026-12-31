import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WORLDS_BY_ID } from '../config/worlds';
import { getWorldCatalog } from '../data/catalogs';
import { LecternBookDialog } from './LecternBookDialog';

describe('LecternBookDialog', () => {
  it('pages through the 2-page Gaia written book (Welcome + How to Join with Prism instructions) and closes via Done or Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <LecternBookDialog
        world={WORLDS_BY_ID.gaia}
        catalog={getWorldCatalog('gaia')}
        onClose={onClose}
      />,
    );

    const page = screen.getByTestId('lectern-book-page');
    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 1 of 2');
    expect(page.className).toContain('h-[470px]');
    expect(page).toHaveTextContent('Welcome to Gaia');
    expect(page).toHaveTextContent(/forever world/i);
    expect(screen.getByTestId('book-prev-page')).toBeDisabled();
    expect(screen.getByTestId('book-next-page').querySelector('svg')).toBeInTheDocument();

    await user.click(screen.getByTestId('book-next-page'));
    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 2 of 2');
    expect(page).toHaveTextContent('How to Join');
    expect(page).toHaveTextContent('Minecraft 1.21.4');
    expect(page).toHaveTextContent(/whitelisted/i);
    expect(page).toHaveTextContent(/Prism Launcher/i);
    expect(page).toHaveTextContent(/Add Instance/i);
    expect(page).not.toHaveTextContent(/proxy/i);
    expect(screen.getByTestId('book-next-page')).toBeDisabled();

    await user.click(screen.getByTestId('book-prev-page'));
    expect(screen.getByTestId('book-page-counter')).toHaveTextContent('Page 1 of 2');

    await user.click(screen.getByTestId('station-close-button'));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders Helios steampunk/solarpunk welcome copy on Page 1 and Helios requirements on Page 2', async () => {
    const user = userEvent.setup();
    render(
      <LecternBookDialog
        world={WORLDS_BY_ID.helios}
        catalog={getWorldCatalog('helios')}
        onClose={vi.fn()}
      />,
    );

    const page = screen.getByTestId('lectern-book-page');
    expect(page).toHaveTextContent('Welcome to Helios');
    expect(page).toHaveTextContent(/steampunk and solarpunk/i);

    await user.click(screen.getByTestId('book-next-page'));
    expect(page).toHaveTextContent('Minecraft 1.21.1');
    expect(page).toHaveTextContent('helios.itsmau.fyi');
  });
});
