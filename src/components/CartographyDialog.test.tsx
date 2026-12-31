import { act, fireEvent, render, screen } from '@testing-library/react';
import { WORLDS_BY_ID } from '../config/worlds';
import { CartographyDialog } from './CartographyDialog';

describe('CartographyDialog', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders strictly the embedded Squaremap iframe inside a pure-code Minecraft map frame with zero visible header or text', () => {
    const onClose = vi.fn();
    render(<CartographyDialog world={WORLDS_BY_ID.gaia} onClose={onClose} />);

    const dialog = screen.getByTestId('station-dialog-cartography');
    expect(dialog).toHaveAttribute('aria-label', 'Gaia live map');
    expect(dialog.textContent?.trim()).toBe('');
    expect(dialog.innerHTML).not.toContain('minecraft_map.webp');

    expect(screen.getByTestId('minecraft-map-frame')).toBeInTheDocument();

    const iframe = screen.getByTestId('cartography-map-iframe');
    expect(iframe).toHaveAttribute('src', 'https://gaia.itsmau.fyi');
    expect(iframe).toHaveAttribute('title', 'Gaia live Squaremap');

    fireEvent.load(iframe);
    expect(screen.queryByTestId('cartography-fallback')).not.toBeInTheDocument();
    expect(dialog.textContent?.trim()).toBe('');
  });

  it('dismisses on backdrop click or Escape key', () => {
    const onClose = vi.fn();
    render(<CartographyDialog world={WORLDS_BY_ID.gaia} onClose={onClose} />);

    fireEvent.click(screen.getByTestId('station-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('shows a minimal Minecraft Empty Map fallback on timeout with retry and external link', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(
      <CartographyDialog world={WORLDS_BY_ID.helios} onClose={onClose} loadTimeoutMs={3000} />,
    );

    act(() => {
      vi.advanceTimersByTime(3100);
    });

    const fallback = screen.getByTestId('cartography-fallback');
    expect(fallback).toHaveTextContent('Empty Map');
    expect(screen.getByTestId('cartography-external-link')).toHaveAttribute(
      'href',
      'https://helios.itsmau.fyi',
    );

    fireEvent.click(screen.getByTestId('cartography-retry'));
    expect(screen.queryByTestId('cartography-fallback')).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
