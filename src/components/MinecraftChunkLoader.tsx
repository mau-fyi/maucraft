import { useEffect, useRef } from 'react';
import { CHUNK_GRID_SIZE, CHUNK_PALETTE, computeChunkGrid } from './chunkLoadingSim';

export interface MinecraftChunkLoaderProps {
  /** Normalized progress in [0..1] */
  progress: number;
  className?: string;
}

export function MinecraftChunkLoader({ progress, className = '' }: MinecraftChunkLoaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clamped = Math.max(0, Math.min(1, progress));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const grid = computeChunkGrid(clamped);
    for (let y = 0; y < CHUNK_GRID_SIZE; y++) {
      for (let x = 0; x < CHUNK_GRID_SIZE; x++) {
        const stage = grid[y * CHUNK_GRID_SIZE + x] ?? 0;
        ctx.fillStyle = CHUNK_PALETTE[stage] ?? '#000000';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, [clamped]);

  return (
    <canvas
      ref={canvasRef}
      width={CHUNK_GRID_SIZE}
      height={CHUNK_GRID_SIZE}
      aria-hidden="true"
      data-testid="minecraft-chunk-canvas"
      data-progress={Math.round(clamped * 100)}
      className={`pixel-art h-48 w-48 bg-black shadow-[0_8px_28px_rgba(0,0,0,0.85)] sm:h-56 sm:w-56 ${className}`}
    />
  );
}
