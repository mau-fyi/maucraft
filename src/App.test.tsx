import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from './App';

describe('App routing and world hub navigation', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ online: true, players: { online: 1, max: 20 } }),
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Home viewport at / with Maucraft title and itsmau.fyi subheader', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App skipLoader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Maucraft' })).toBeInTheDocument();
    expect(screen.getByText('itsmau.fyi')).toBeInTheDocument();
    expect(screen.getByTestId('portal-gaia')).toBeInTheDocument();
    expect(screen.getByTestId('portal-helios')).toBeInTheDocument();
  });

  it('loads Gaia hub directly at /gaia with zoomed left crop and direct address', async () => {
    render(
      <MemoryRouter initialEntries={['/gaia']}>
        <App skipLoader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Gaia' })).toBeInTheDocument();
    expect(screen.getByTestId('signboard-copy-address')).toHaveTextContent('gaia.itsmau.fyi');
    expect(screen.getByTestId('scene-layer-stack').style.transformOrigin).toBe('28% 54%');
    expect(screen.queryByTestId('return-home-link')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('signboard-status')).toHaveTextContent('Online');
    });
  });

  it('loads Helios hub directly at /helios with zoomed right crop and direct address', async () => {
    render(
      <MemoryRouter initialEntries={['/helios']}>
        <App skipLoader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Helios' })).toBeInTheDocument();
    expect(screen.getByTestId('signboard-copy-address')).toHaveTextContent('helios.itsmau.fyi');
    expect(screen.getByTestId('scene-layer-stack').style.transformOrigin).toBe('72% 54%');
    await waitFor(() => {
      expect(screen.getByTestId('signboard-status')).toHaveTextContent('Online');
    });
  });

  it('redirects unknown route paths cleanly back to the Home viewport', () => {
    render(
      <MemoryRouter initialEntries={['/does-not-exist/deep']}>
        <App skipLoader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Maucraft' })).toBeInTheDocument();
    expect(screen.getByTestId('portal-gaia')).toBeInTheDocument();
  });
});
