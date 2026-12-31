import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { type BackdropCrop, type NormalizedRect, PORTAL_CONFIG } from '../config/worlds';

export interface SceneLayer {
  id: string;
  src: string;
  alt?: string;
  /** Depth plane index (0 = sky, 1 = distant, 2 = midground/portals, 3 = foreground) */
  plane: 0 | 1 | 2 | 3;
}

export interface SceneCanvasProps {
  layers: readonly SceneLayer[];
  /** Optional zoomed hemisphere crop (used by World Hub backdrops) */
  crop?: BackdropCrop;
  /** Fires once all configured scene layer images finish loading (or settle on error) */
  onReady?: () => void;
  /** Normalized-stage children positioned relative to the 2000x2000 canvas */
  stageChildren?: ReactNode;
  /** Viewport-anchored children (e.g., fixed headers or HUD overlays) */
  viewportChildren?: ReactNode;
  className?: string;
}

export const DEFAULT_COMPOSITE_LAYERS: readonly SceneLayer[] = [
  {
    id: 'home-composite',
    src: PORTAL_CONFIG.masterArt.compositePath,
    alt: 'Maucraft split Gaia natural biome and Helios industrial landscape',
    plane: 1,
  },
];

export function normalizedRectToStyle(rect: NormalizedRect): CSSProperties {
  return {
    left: `${rect.x * 100}%`,
    top: `${rect.y * 100}%`,
    width: `${rect.width * 100}%`,
    height: `${rect.height * 100}%`,
    transform: 'translate(-50%, -50%)',
  };
}

export function SceneCanvas({
  layers,
  crop,
  onReady,
  stageChildren,
  viewportChildren,
  className = '',
}: SceneCanvasProps) {
  const settledIdsRef = useRef<Set<string>>(new Set());
  const readyFiredRef = useRef(false);

  useEffect(() => {
    settledIdsRef.current = new Set();
    readyFiredRef.current = false;
    if (layers.length === 0) {
      readyFiredRef.current = true;
      onReady?.();
    }
  }, [layers, onReady]);

  function markLayerSettled(id: string) {
    settledIdsRef.current.add(id);
    if (!readyFiredRef.current && settledIdsRef.current.size >= layers.length) {
      readyFiredRef.current = true;
      onReady?.();
    }
  }

  const orderedLayers = [...layers].sort((a, b) => a.plane - b.plane);

  const cropStyle: CSSProperties | undefined = crop
    ? {
        transformOrigin: `${crop.originXPercent}% ${crop.originYPercent}%`,
        transform: `scale(${crop.scale})`,
      }
    : undefined;

  return (
    <div
      data-testid="scene-viewport"
      className={`relative h-dvh w-dvw overflow-hidden bg-stone-950 select-none ${className}`}
    >
      {/* Centered 1:1 square stage covering 16:9, 1:1, and 20:9 without horizontal scroll */}
      <div
        data-testid="scene-stage"
        data-master-width={PORTAL_CONFIG.masterArt.width}
        data-master-height={PORTAL_CONFIG.masterArt.height}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: 'max(100dvw, 100dvh)',
          height: 'max(100dvw, 100dvh)',
        }}
      >
        <div
          data-testid="scene-layer-stack"
          className="relative h-full w-full"
          style={cropStyle}
        >
          {orderedLayers.map((layer) => (
            <img
              key={layer.id}
              src={layer.src}
              alt={layer.alt ?? ''}
              aria-hidden={layer.alt ? undefined : true}
              data-testid={`scene-layer-${layer.id}`}
              data-plane={layer.plane}
              draggable={false}
              onLoad={() => markLayerSettled(layer.id)}
              onError={() => markLayerSettled(layer.id)}
              className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          ))}
        </div>

        {stageChildren ? (
          <div data-testid="scene-stage-overlays" className="absolute inset-0">
            {stageChildren}
          </div>
        ) : null}
      </div>

      {viewportChildren}
    </div>
  );
}
