import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './HomePage';

function renderHome(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/gaia" element={<div>Gaia Destination</div>} />
        <Route path="/helios" element={<div>Helios Destination</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  it('displays strictly the Maucraft header, itsmau.fyi subheader, and both portals without extra nav chrome', () => {
    renderHome();

    expect(screen.getByRole('heading', { level: 1, name: 'Maucraft' })).toBeInTheDocument();
    expect(screen.getByText('itsmau.fyi')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(screen.getByTestId('portal-gaia')).toHaveTextContent('Forever World | Vanilla Like | VR');
    expect(screen.getByTestId('portal-helios')).toHaveTextContent(
      'Create | Aeronautics | Electricity',
    );

    const main = screen.getByRole('main');
    expect(main.className).toContain('mc-crosshair');
  });

  it('focuses portals in left-to-right keyboard Tab order and navigates to Gaia and Helios', async () => {
    const user = userEvent.setup();
    renderHome();

    await user.tab();
    expect(screen.getByTestId('portal-gaia')).toHaveFocus();

    await user.tab();
    expect(screen.getByTestId('portal-helios')).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(screen.getByText('Helios Destination')).toBeInTheDocument();
  });

  it('navigates to Gaia when clicking the Gaia portal', async () => {
    const user = userEvent.setup();
    renderHome();

    await user.click(screen.getByTestId('portal-gaia'));
    expect(screen.getByText('Gaia Destination')).toBeInTheDocument();
  });
});
