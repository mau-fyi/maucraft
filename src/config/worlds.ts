export type WorldId = 'gaia' | 'helios';

export type DialogStationId = 'lectern' | 'cartography' | 'loot-chest';

export type StationId = 'signboard' | DialogStationId;

export interface NormalizedRect {
  /** Horizontal center in normalized [0..1] master canvas coordinates */
  x: number;
  /** Vertical center in normalized [0..1] master canvas coordinates */
  y: number;
  /** Width fraction in normalized (0..1] master canvas coordinates */
  width: number;
  /** Height fraction in normalized (0..1] master canvas coordinates */
  height: number;
}

export interface BackdropCrop {
  /** Horizontal focus point percentage (0..100) within the square artwork */
  originXPercent: number;
  /** Vertical focus point percentage (0..100) within the square artwork */
  originYPercent: number;
  /** Zoom factor applied to the realm backdrop */
  scale: number;
}

export interface StationMeta {
  id: StationId;
  name: string;
  shortLabel: string;
  description: string;
}

export interface WorldTheme {
  accentHex: string;
  badgeClass: string;
  borderClass: string;
  hoverBorderClass: string;
  hoverGlowClass: string;
  panelBgClass: string;
  portalFrameLabel: string;
}

export interface WorldConfig {
  id: WorldId;
  name: string;
  route: `/${WorldId}`;
  label: string;
  serverAddress: string;
  proxyAddress: string;
  squaremapUrl: string;
  statusApiUrl: string;
  portalAnchor: NormalizedRect;
  hubBackdropCrop: BackdropCrop;
  theme: WorldTheme;
}

export const PORTAL_CONFIG = {
  siteDomain: 'mc.itsmau.fyi',
  title: 'Maucraft',
  serverAddress: 'itsmau.fyi',
  masterArt: {
    compositePath: '/bg.jpeg',
    width: 1024,
    height: 1024,
  },
} as const;

export interface DialogStationMeta extends StationMeta {
  id: DialogStationId;
}

export const HUB_DIALOG_STATIONS: readonly DialogStationMeta[] = [
  {
    id: 'lectern',
    name: 'Lectern',
    shortLabel: 'Lectern',
    description: 'Prerequisite client builds and step-by-step setup walkthrough.',
  },
  {
    id: 'cartography',
    name: 'Cartography Table',
    shortLabel: 'Cartography Table',
    description: 'Interactive Squaremap live view of the world.',
  },
  {
    id: 'loot-chest',
    name: 'Loot Chest',
    shortLabel: 'Loot Chest',
    description: 'Optional add-on manager and Prism Launcher .mrpack exporter.',
  },
] as const;

export const HUB_STATIONS: readonly StationMeta[] = [
  {
    id: 'signboard',
    name: 'Wooden Signboard',
    shortLabel: 'Signboard',
    description: 'Server address, operating status, and live player count.',
  },
  ...HUB_DIALOG_STATIONS,
] as const;

export const WORLDS_BY_ID: Record<WorldId, WorldConfig> = {
  gaia: {
    id: 'gaia',
    name: 'Gaia',
    route: '/gaia',
    label: 'Forever World | Vanilla Like | VR',
    serverAddress: 'gaia.itsmau.fyi',
    proxyAddress: PORTAL_CONFIG.serverAddress,
    squaremapUrl: 'https://gaia.itsmau.fyi',
    statusApiUrl: 'https://api.mcstatus.io/v2/status/java/gaia.itsmau.fyi',
    portalAnchor: {
      x: 0.325,
      y: 0.55,
      width: 0.2,
      height: 0.22,
    },
    hubBackdropCrop: {
      originXPercent: 28,
      originYPercent: 54,
      scale: 1.9,
    },
    theme: {
      accentHex: '#a855f7',
      badgeClass: 'bg-purple-950/90 text-purple-100 border-purple-400/70',
      borderClass: 'border-purple-400/80',
      hoverBorderClass: 'hover:border-purple-300 focus-visible:border-purple-300',
      hoverGlowClass:
        'hover:shadow-[0_0_28px_rgba(168,85,247,0.65)] focus-visible:shadow-[0_0_28px_rgba(168,85,247,0.65)]',
      panelBgClass: 'bg-emerald-950/90',
      portalFrameLabel: 'Overgrown obsidian portal with deep violet energy',
    },
  },
  helios: {
    id: 'helios',
    name: 'Helios',
    route: '/helios',
    label: 'Create | Aeronautics | Electricity',
    serverAddress: 'helios.itsmau.fyi',
    proxyAddress: PORTAL_CONFIG.serverAddress,
    squaremapUrl: 'https://helios.itsmau.fyi',
    statusApiUrl: 'https://api.mcstatus.io/v2/status/java/helios.itsmau.fyi',
    portalAnchor: {
      x: 0.67,
      y: 0.55,
      width: 0.22,
      height: 0.22,
    },
    hubBackdropCrop: {
      originXPercent: 72,
      originYPercent: 54,
      scale: 1.9,
    },
    theme: {
      accentHex: '#f59e0b',
      badgeClass: 'bg-amber-950/90 text-amber-100 border-amber-400/70',
      borderClass: 'border-amber-400/80',
      hoverBorderClass: 'hover:border-amber-300 focus-visible:border-amber-300',
      hoverGlowClass:
        'hover:shadow-[0_0_28px_rgba(245,158,11,0.65)] focus-visible:shadow-[0_0_28px_rgba(245,158,11,0.65)]',
      panelBgClass: 'bg-stone-900/90',
      portalFrameLabel: 'Weathered copper and kinetic gear portal with amber-gold energy',
    },
  },
};

export const WORLDS_LIST: readonly WorldConfig[] = [
  WORLDS_BY_ID.gaia,
  WORLDS_BY_ID.helios,
];

export function isWorldId(value: string): value is WorldId {
  return value === 'gaia' || value === 'helios';
}

export function getWorldConfig(id: string | undefined): WorldConfig | undefined {
  if (!id || !isWorldId(id)) {
    return undefined;
  }
  return WORLDS_BY_ID[id];
}
