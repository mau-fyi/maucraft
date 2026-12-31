import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { App } from '../App';

function HistoryBackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" data-testid="test-history-back" onClick={() => navigate(-1)}>
      History Back
    </button>
  );
}

describe('Portal vertical slice integration', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ online: true, players: { online: 3, max: 20 } }),
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('traverses Loading -> Home -> Gaia Hub -> Back -> Home -> Helios Hub -> Back -> Home with dirt-block wipes and zero console errors', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    try {
      render(
        <MemoryRouter initialEntries={['/']}>
          <HistoryBackButton />
          <App />
        </MemoryRouter>,
      );

      // 1. Initial loading shell appears and dismisses once composite art settles
      expect(screen.getByTestId('loading-shell')).toBeInTheDocument();
      fireEvent.load(screen.getByTestId('scene-layer-home-composite'));

      await waitFor(() => {
        expect(screen.queryByTestId('loading-shell')).not.toBeInTheDocument();
      });

      // 2. Home -> Gaia Hub (L->R dirt-block wipe) -> Signboard + Loot Chest -> Browser Back (R->L wipe)
      await user.click(screen.getByTestId('portal-gaia'));
      expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
        'data-direction',
        'left-to-right',
      );
      expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute('data-block-theme', 'dirt');
      await waitFor(
        () => {
          expect(screen.getByRole('heading', { level: 1, name: 'Gaia' })).toBeInTheDocument();
          expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();
        },
        { timeout: 2500 },
      );
      await waitFor(() => {
        expect(screen.getByTestId('signboard-status')).toHaveTextContent('Online');
      });

      await user.click(screen.getByTestId('signboard-copy-address'));
      expect(writeText).toHaveBeenCalledWith('gaia.itsmau.fyi');

      await user.click(screen.getByTestId('station-loot-chest'));
      await waitFor(
        () => {
          expect(screen.getByTestId('station-dialog-loot-chest')).toHaveTextContent(
            'MauCraft - Gaia',
          );
        },
        { timeout: 1500 },
      );

      // Clicking Complementary Shaders directly auto-enables Iris Shaders as its required dependency
      expect(screen.getByTestId('chest-slot-iris-shaders')).toHaveAttribute(
        'data-selected',
        'false',
      );
      await user.click(screen.getByTestId('chest-slot-complementary-shaders'));
      expect(screen.getByTestId('chest-slot-iris-shaders')).toHaveAttribute(
        'data-selected',
        'true',
      );
      expect(screen.getByTestId('chest-slot-complementary-shaders')).toHaveAttribute(
        'data-selected',
        'true',
      );

      await user.click(screen.getByTestId('station-close-button'));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      await user.click(screen.getByTestId('test-history-back'));
      expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
        'data-direction',
        'right-to-left',
      );
      await waitFor(
        () => {
          expect(screen.getByRole('heading', { level: 1, name: 'Maucraft' })).toBeInTheDocument();
          expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();
        },
        { timeout: 2500 },
      );

      // 3. Home -> Helios Hub (R->L dirt-block wipe) -> Cartography Table -> Browser Back (L->R wipe)
      await user.click(screen.getByTestId('portal-helios'));
      expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
        'data-direction',
        'right-to-left',
      );
      await waitFor(
        () => {
          expect(screen.getByRole('heading', { level: 1, name: 'Helios' })).toBeInTheDocument();
          expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();
        },
        { timeout: 2500 },
      );

      await user.click(screen.getByTestId('station-cartography'));
      expect(screen.getByTestId('minecraft-map-frame')).toBeInTheDocument();
      const iframe = screen.getByTestId('cartography-map-iframe');
      expect(iframe).toHaveAttribute('src', 'https://helios.itsmau.fyi');
      fireEvent.load(iframe);
      expect(screen.queryByTestId('cartography-fallback')).not.toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      await user.click(screen.getByTestId('test-history-back'));
      expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
        'data-direction',
        'left-to-right',
      );
      await waitFor(
        () => {
          expect(screen.getByRole('heading', { level: 1, name: 'Maucraft' })).toBeInTheDocument();
          expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();
        },
        { timeout: 2500 },
      );
      expect(screen.queryByTestId('loading-shell')).not.toBeInTheDocument();

      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  }, 10_000);
});
