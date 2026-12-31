import { render, screen } from '@testing-library/react';
import {
  MAP_BORDER_COLOR,
  MAP_PARCHMENT_COLOR,
  MinecraftMapFrame,
  buildMinecraftMapSvg,
  createMinecraftMapBorderDataUri,
} from './MinecraftMapFrame';

describe('MinecraftMapFrame', () => {
  it('generates a crisp 3-color pixel-art SVG using the exact Minecraft map palette and no external image files', () => {
    const svg = buildMinecraftMapSvg();
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain(MAP_PARCHMENT_COLOR);
    expect(svg).toContain(MAP_BORDER_COLOR);
    expect(svg).not.toContain('minecraft_map.webp');

    const uri = createMinecraftMapBorderDataUri();
    expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true);
  });

  it('renders a 9-slice border-image frame with pixelated rendering around its children', () => {
    render(
      <MinecraftMapFrame>
        <div data-testid="map-inner">Map content</div>
      </MinecraftMapFrame>,
    );

    const frame = screen.getByTestId('minecraft-map-frame');
    expect(frame.className).toContain('pixel-art');
    expect(frame.style.borderImageSource).toContain('data:image/svg+xml');
    expect(frame.style.borderImageSlice).toContain('6');
    expect(screen.getByTestId('map-inner')).toBeInTheDocument();
  });
});
