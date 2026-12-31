import { MinecraftTitlePlaque } from '../components/MinecraftTitlePlaque';
import { PORTAL_CONFIG, WORLDS_LIST } from '../config/worlds';
import {
  DEFAULT_COMPOSITE_LAYERS,
  SceneCanvas,
  normalizedRectToStyle,
} from '../scene/SceneCanvas';
import { TransitionLink } from '../transitions/TransitionContext';

export interface HomePageProps {
  onSceneReady?: () => void;
}

export function HomePage({ onSceneReady }: HomePageProps) {
  return (
    <main className="mc-crosshair h-dvh w-dvw overflow-hidden">
      <SceneCanvas
        layers={DEFAULT_COMPOSITE_LAYERS}
        onReady={onSceneReady}
        stageChildren={
          <>
            {WORLDS_LIST.map((world) => (
              <TransitionLink
                key={world.id}
                to={world.route}
                data-testid={`portal-${world.id}`}
                aria-label={`${world.name} — ${world.label}`}
                style={normalizedRectToStyle(world.portalAnchor)}
                className={`group absolute flex flex-col items-center justify-start rounded-sm border-2 border-transparent p-1 text-center transition-all duration-150 hover:scale-[1.03] hover:bg-stone-950/15 focus-visible:scale-[1.03] focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none ${world.theme.hoverBorderClass} ${world.theme.hoverGlowClass}`}
              >
                <span className="sr-only">{world.theme.portalFrameLabel}</span>
                <div className="pointer-events-none -mt-10 sm:-mt-12">
                  <MinecraftTitlePlaque
                    variant={world.id}
                    title={world.name}
                    subtitle={world.label}
                    as="span"
                    size="sm"
                  />
                </div>
              </TransitionLink>
            ))}
          </>
        }
        viewportChildren={
          <header className="pointer-events-none fixed inset-x-0 top-5 z-20 flex flex-col items-center px-4 text-center sm:top-8">
            <MinecraftTitlePlaque
              variant="maucraft"
              title={PORTAL_CONFIG.title}
              subtitle={PORTAL_CONFIG.serverAddress}
              size="lg"
            />
          </header>
        }
      />
    </main>
  );
}
