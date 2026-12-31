import { fireEvent, render, screen } from '@testing-library/react';
import {
  DEFAULT_COMPOSITE_LAYERS,
  SceneCanvas,
  type SceneLayer,
  normalizedRectToStyle,
} from './SceneCanvas';

describe('SceneCanvas', () => {
  it('renders ordered 2000x2000 pixelated layers and enforces overflow-hidden square cover framing', () => {
    const layers: SceneLayer[] = [
      { id: 'portals', src: '/art/04-portals.png', plane: 2 },
      { id: 'sky', src: '/art/01-sky.png', plane: 0, alt: 'Sky backdrop' },
      { id: 'distant', src: '/art/02-distant.png', plane: 1 },
    ];

    render(<SceneCanvas layers={layers} />);

    const viewport = screen.getByTestId('scene-viewport');
    expect(viewport.className).toContain('overflow-hidden');

    const stage = screen.getByTestId('scene-stage');
    expect(stage).toHaveAttribute('data-master-width', '1024');
    expect(stage).toHaveAttribute('data-master-height', '1024');
    expect(stage.style.width).toBe('max(100dvw, 100dvh)');
    expect(stage.style.height).toBe('max(100dvw, 100dvh)');

    const stack = screen.getByTestId('scene-layer-stack');
    const renderedImgs = Array.from(stack.querySelectorAll('img'));
    expect(renderedImgs.map((img) => img.getAttribute('data-plane'))).toEqual(['0', '1', '2']);
    for (const img of renderedImgs) {
      expect(img.className).toContain('pixel-art');
    }
  });

  it('invokes onReady once all layer images settle', () => {
    const onReady = vi.fn();
    render(<SceneCanvas layers={DEFAULT_COMPOSITE_LAYERS} onReady={onReady} />);

    expect(onReady).not.toHaveBeenCalled();
    fireEvent.load(screen.getByTestId('scene-layer-home-composite'));
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('applies zoomed realm crop transforms and converts normalized [0..1] rects into CSS percentages', () => {
    render(
      <SceneCanvas
        layers={DEFAULT_COMPOSITE_LAYERS}
        crop={{ originXPercent: 22, originYPercent: 52, scale: 1.9 }}
      />,
    );

    const stack = screen.getByTestId('scene-layer-stack');
    expect(stack.style.transformOrigin).toBe('22% 52%');
    expect(stack.style.transform).toBe('scale(1.9)');

    expect(normalizedRectToStyle({ x: 0.25, y: 0.54, width: 0.22, height: 0.26 })).toEqual({
      left: '25%',
      top: '54%',
      width: '22%',
      height: '26%',
      transform: 'translate(-50%, -50%)',
    });
  });
});
