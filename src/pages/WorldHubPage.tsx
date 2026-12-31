import { useRef, useState } from 'react';
import { CartographyDialog } from '../components/CartographyDialog';
import { ChestDialog } from '../components/ChestDialog';
import { ChestStationBlock } from '../components/ChestStationBlock';
import { LecternBookDialog } from '../components/LecternBookDialog';
import { MinecraftTitlePlaque } from '../components/MinecraftTitlePlaque';
import { WoodenSignboard } from '../components/WoodenSignboard';
import { type DialogStationId, WORLDS_BY_ID, type WorldId } from '../config/worlds';
import { getWorldCatalog } from '../data/catalogs';
import { DEFAULT_COMPOSITE_LAYERS, SceneCanvas } from '../scene/SceneCanvas';

export interface WorldHubPageProps {
  worldId: WorldId;
  onSceneReady?: () => void;
}

export function WorldHubPage({ worldId, onSceneReady }: WorldHubPageProps) {
  const world = WORLDS_BY_ID[worldId];
  const catalog = getWorldCatalog(worldId);
  const [activeStation, setActiveStation] = useState<DialogStationId | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  function openStation(stationId: DialogStationId, triggerEl: HTMLButtonElement | null) {
    lastTriggerRef.current = triggerEl;
    setActiveStation(stationId);
  }

  function closeStation() {
    setActiveStation(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }

  return (
    <main className="mc-crosshair h-dvh w-dvw overflow-hidden">
      <SceneCanvas
        layers={DEFAULT_COMPOSITE_LAYERS}
        crop={world.hubBackdropCrop}
        onReady={onSceneReady}
        viewportChildren={
          <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-stone-950/45 p-4 sm:p-8">
            <header className="mx-auto flex w-full max-w-5xl justify-center">
              <MinecraftTitlePlaque
                variant={world.id}
                title={world.name}
                subtitle={world.label}
                size="md"
              />
            </header>

            <section
              aria-label={`${world.name} hub stations`}
              className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center gap-8 py-6"
            >
              <WoodenSignboard world={world} />

              <div className="flex flex-wrap items-end justify-center gap-6 sm:gap-12">
                <button
                  type="button"
                  data-testid="station-lectern"
                  onClick={(event) => openStation('lectern', event.currentTarget)}
                  className="group flex flex-col items-center gap-2 rounded-sm p-2 text-center transition-transform duration-150 hover:-translate-y-1.5 hover:scale-105 focus-visible:-translate-y-1.5 focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
                >
                  <img
                    src="/lectern.png"
                    alt=""
                    aria-hidden="true"
                    data-testid="lectern-block-sprite"
                    draggable={false}
                    className="pixel-art h-auto w-28 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.8)] sm:w-32"
                  />
                  <span className="mc-nametag px-3 py-1 text-xs font-bold tracking-wider uppercase">
                    Information
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="station-cartography"
                  onClick={(event) => openStation('cartography', event.currentTarget)}
                  className="group flex flex-col items-center gap-2 rounded-sm p-2 text-center transition-transform duration-150 hover:-translate-y-1.5 hover:scale-105 focus-visible:-translate-y-1.5 focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
                >
                  <img
                    src="/cartography_table.png"
                    alt=""
                    aria-hidden="true"
                    data-testid="cartography-block-sprite"
                    draggable={false}
                    className="pixel-art h-auto w-28 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.8)] sm:w-32"
                  />
                  <span className="mc-nametag px-3 py-1 text-xs font-bold tracking-wider uppercase">
                    Live Map
                  </span>
                </button>

                <ChestStationBlock
                  label="Add Ons"
                  isDialogOpen={activeStation === 'loot-chest'}
                  onOpenDialog={(el) => openStation('loot-chest', el)}
                />
              </div>
            </section>
          </div>
        }
      />

      {activeStation === 'cartography' ? (
        <CartographyDialog world={world} onClose={closeStation} />
      ) : null}

      {activeStation === 'lectern' ? (
        <LecternBookDialog world={world} catalog={catalog} onClose={closeStation} />
      ) : null}

      {activeStation === 'loot-chest' ? (
        <ChestDialog world={world} catalog={catalog} onClose={closeStation} />
      ) : null}
    </main>
  );
}
