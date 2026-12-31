import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { WorldHubPage } from './WorldHubPage';

describe('WorldHubPage stations', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        online: true,
        players: { online: 6, max: 20 },
      }),
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders oak Wooden Signboard inline and isometric Minecraft block triggers with Lectern book, Cartography map, and Chest inventory dialogs', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    render(
      <MemoryRouter initialEntries={['/gaia']}>
        <WorldHubPage worldId="gaia" />
      </MemoryRouter>,
    );

    // Inline Wooden Signboard + update title plaque
    expect(screen.getByTestId('plaque-gaia')).toBeInTheDocument();
    expect(screen.getByTestId('wooden-signboard')).toBeInTheDocument();
    expect(screen.queryByTestId('station-signboard')).not.toBeInTheDocument();

    // Block sprites with floating labels beneath each block (info, Live Map, Add Ons)
    expect(screen.getByTestId('station-lectern')).toHaveTextContent(/^info$/i);
    expect(screen.getByTestId('station-cartography')).toHaveTextContent('Live Map');
    expect(screen.getByTestId('station-loot-chest')).toHaveTextContent('Add Ons');
    expect(screen.getByTestId('lectern-block-sprite')).toHaveAttribute('src', '/lectern.png');
    expect(screen.getByTestId('cartography-block-sprite')).toHaveAttribute(
      'src',
      '/cartography_table.png',
    );
    expect(screen.getByTestId('chest-block-sprite')).toHaveAttribute('src', '/chest_closed.png');
    expect(screen.queryByTestId('signboard-refresh')).not.toBeInTheDocument();
    expect(screen.getByTestId('wooden-signboard')).not.toHaveTextContent(/proxy/i);

    await waitFor(() => {
      expect(screen.getByTestId('signboard-status')).toHaveTextContent('Online');
    });
    expect(screen.getByTestId('signboard-player-count')).toHaveTextContent('6 / 20 players');

    await user.click(screen.getByTestId('signboard-copy-address'));
    expect(writeText).toHaveBeenCalledWith('gaia.itsmau.fyi');
    expect(screen.getByTestId('mc-chat-toast')).toHaveTextContent(
      'Copied gaia.itsmau.fyi to clipboard!',
    );

    // Open Information Written Book
    await user.click(screen.getByTestId('station-lectern'));
    expect(screen.getByTestId('lectern-book-page')).toHaveTextContent('Welcome to Gaia');
    await user.click(screen.getByTestId('book-next-page'));
    expect(screen.getByTestId('lectern-book-page')).toHaveTextContent('Minecraft 1.21.4');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open Cartography Table with frameless embedded Squaremap iframe inside Minecraft map frame
    await user.click(screen.getByTestId('station-cartography'));
    expect(screen.getByTestId('minecraft-map-frame')).toBeInTheDocument();
    const iframe = screen.getByTestId('cartography-map-iframe');
    expect(iframe).toHaveAttribute('src', 'https://gaia.itsmau.fyi');
    expect(screen.getByTestId('station-dialog-cartography').textContent?.trim()).toBe('');
    await user.click(screen.getByTestId('station-modal-backdrop'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Click Loot Chest -> plays chest.gif opening animation -> opens Minecraft Chest GUI
    await user.click(screen.getByTestId('station-loot-chest'));
    expect(screen.getByTestId('station-loot-chest')).toHaveAttribute('data-chest-state', 'opening');

    await waitFor(
      () => {
        expect(screen.getByTestId('station-dialog-loot-chest')).toBeInTheDocument();
      },
      { timeout: 1500 },
    );
    expect(screen.getByTestId('station-loot-chest')).toHaveAttribute('data-chest-state', 'open');
    expect(screen.getByTestId('station-dialog-loot-chest')).toHaveTextContent('MauCraft - Gaia');
    expect(screen.getByTestId('chest-advancement-tree')).toBeInTheDocument();
    expect(screen.getByTestId('chest-export-button')).toBeInTheDocument();

    // Swap AmbientSounds -> Atmosphere directly in the unified chest tree
    await user.click(screen.getByTestId('chest-slot-atmosphere'));
    expect(screen.getByTestId('chest-resolution-banner')).toHaveTextContent(
      'Switched to Atmosphere',
    );

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('station-loot-chest')).toHaveAttribute('data-chest-state', 'closed');
  });

  it('supports keyboard navigation across inline signboard controls and all three block stations with no Return Home button', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/helios']}>
        <WorldHubPage worldId="helios" />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId('return-home-link')).not.toBeInTheDocument();
    expect(screen.queryByTestId('signboard-refresh')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByTestId('signboard-copy-address')).toHaveFocus();

    await user.tab();
    expect(screen.getByTestId('station-lectern')).toHaveFocus();

    await user.tab();
    expect(screen.getByTestId('station-cartography')).toHaveFocus();

    await user.tab();
    expect(screen.getByTestId('station-loot-chest')).toHaveFocus();

    await user.keyboard('{Enter}');
    await waitFor(
      () => {
        expect(screen.getByTestId('station-dialog-loot-chest')).toHaveTextContent(
          'MauCraft - Helios',
        );
      },
      { timeout: 1500 },
    );
    expect(screen.getByTestId('station-close-button')).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
