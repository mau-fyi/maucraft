import { render, screen } from '@testing-library/react';
import {
  MinecraftTitlePlaque,
  createOakSignSvgDataUri,
} from './MinecraftTitlePlaque';

describe('MinecraftTitlePlaque & oak sign texture', () => {
  it('generates a pure-code multi-plank oak sign SVG data-URI', () => {
    const uri = createOakSignSvgDataUri();
    expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true);
    const decoded = decodeURIComponent(uri);
    expect(decoded).toContain('shape-rendering="crispEdges"');
    expect(decoded).toContain('#8b5e36');
    expect(decoded).toContain('#3e2411');
  });

  it('renders maucraft, gaia, and helios update-style title plaques', () => {
    const { rerender } = render(
      <MinecraftTitlePlaque variant="maucraft" title="Maucraft" subtitle="itsmau.fyi" />,
    );
    expect(screen.getByTestId('plaque-maucraft')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Maucraft' })).toBeInTheDocument();
    expect(screen.getByText('itsmau.fyi')).toBeInTheDocument();

    rerender(
      <MinecraftTitlePlaque
        variant="gaia"
        title="Gaia"
        subtitle="Forever World | Vanilla Like | VR"
      />,
    );
    expect(screen.getByTestId('plaque-gaia')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Gaia' })).toBeInTheDocument();

    rerender(
      <MinecraftTitlePlaque
        variant="helios"
        title="Helios"
        subtitle="Create | Aeronautics | Electricity"
        as="span"
        size="sm"
      />,
    );
    expect(screen.getByTestId('plaque-helios')).toBeInTheDocument();
    expect(screen.getByText('Helios')).toBeInTheDocument();
  });
});
