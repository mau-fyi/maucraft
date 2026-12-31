import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WORLDS_BY_ID } from '../config/worlds';
import { WoodenSignboard } from './WoodenSignboard';

describe('WoodenSignboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('displays live online status and player count inline from api.mcstatus.io', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        online: true,
        players: { online: 4, max: 20 },
      }),
    } as Response);

    render(<WoodenSignboard world={WORLDS_BY_ID.gaia} refreshIntervalMs={0} />);

    expect(screen.getByTestId('wooden-signboard').className).toContain('aspect-[2/1]');
    expect(screen.queryByTestId('signboard-refresh')).not.toBeInTheDocument();
    expect(screen.getByTestId('wooden-signboard')).not.toHaveTextContent(/proxy/i);
    expect(screen.getByTestId('signboard-chain-icon')).toBeInTheDocument();
    expect(screen.getByTestId('signboard-copy-address')).toHaveTextContent('gaia.itsmau.fyi');

    await waitFor(() => {
      expect(screen.getByTestId('signboard-status')).toHaveTextContent('Online');
    });
    expect(screen.getByTestId('signboard-player-count')).toHaveTextContent('4 / 20 players');
  });

  it('copies the server address to clipboard and displays an auto-dismissing Minecraft chat toast', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ online: true, players: { online: 2, max: 20 } }),
    } as Response);

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    vi.useFakeTimers();
    render(
      <WoodenSignboard world={WORLDS_BY_ID.helios} toastDurationMs={2500} refreshIntervalMs={0} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('signboard-copy-address'));
    });

    expect(writeText).toHaveBeenCalledWith('helios.itsmau.fyi');
    expect(screen.getByTestId('mc-chat-toast')).toHaveTextContent(
      'Copied helios.itsmau.fyi to clipboard!',
    );

    act(() => {
      vi.advanceTimersByTime(2600);
    });

    expect(screen.queryByTestId('mc-chat-toast')).not.toBeInTheDocument();
  });

  it('shows non-blocking unavailable fallback when telemetry fails while keeping copy functional', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Permission denied'));
    render(<WoodenSignboard world={WORLDS_BY_ID.gaia} refreshIntervalMs={0} />);

    await waitFor(() => {
      expect(screen.getByTestId('signboard-status')).toHaveTextContent('Status unavailable');
    });
    expect(screen.queryByTestId('signboard-player-count')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('signboard-copy-address'));
    expect(screen.getByTestId('mc-chat-toast')).toHaveTextContent(
      'Could not access clipboard — copy gaia.itsmau.fyi manually.',
    );
  });
});
