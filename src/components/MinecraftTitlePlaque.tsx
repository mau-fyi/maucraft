export type TitlePlaqueVariant = 'maucraft' | 'gaia' | 'helios';

/**
 * Generates a pure-code horizontal oak plank SVG pattern modeled after Minecraft oak signs
 * and public/logo.png's top weathered wood plaque (zero external image files).
 */
export function createOakSignSvgDataUri(): string {
  const w = 64;
  const h = 32;
  const rects: string[] = [
    // 4 horizontal oak planks
    '<rect x="0" y="0" width="64" height="7" fill="#8b5e36"/>',
    '<rect x="0" y="7" width="64" height="1" fill="#3e2411"/>',
    '<rect x="0" y="8" width="64" height="7" fill="#7c512c"/>',
    '<rect x="0" y="15" width="64" height="1" fill="#3e2411"/>',
    '<rect x="0" y="16" width="64" height="7" fill="#845731"/>',
    '<rect x="0" y="23" width="64" height="1" fill="#3e2411"/>',
    '<rect x="0" y="24" width="64" height="8" fill="#6f4624"/>',
    // Subtle pixel wood-grain streaks & vertical plank joints
    '<rect x="6" y="2" width="12" height="1" fill="#9c6d42"/>',
    '<rect x="34" y="4" width="16" height="1" fill="#714826"/>',
    '<rect x="22" y="0" width="1" height="7" fill="#4b2d15"/>',
    '<rect x="14" y="10" width="14" height="1" fill="#8f6138"/>',
    '<rect x="46" y="12" width="11" height="1" fill="#643e1f"/>',
    '<rect x="42" y="8" width="1" height="7" fill="#4b2d15"/>',
    '<rect x="4" y="18" width="18" height="1" fill="#95673d"/>',
    '<rect x="28" y="20" width="14" height="1" fill="#6e4625"/>',
    '<rect x="15" y="16" width="1" height="7" fill="#4b2d15"/>',
    '<rect x="10" y="26" width="15" height="1" fill="#7f5430"/>',
    '<rect x="40" y="28" width="16" height="1" fill="#5a371b"/>',
    '<rect x="50" y="24" width="1" height="8" fill="#4b2d15"/>',
  ];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const OAK_SIGN_BACKGROUND = createOakSignSvgDataUri();

export interface MinecraftTitlePlaqueProps {
  variant: TitlePlaqueVariant;
  title: string;
  subtitle?: string;
  /** Semantic heading element (default h1 for page headers, span for portal links) */
  as?: 'h1' | 'span';
  size?: 'lg' | 'md' | 'sm';
  className?: string;
}

export function MinecraftTitlePlaque({
  variant,
  title,
  subtitle,
  as = 'h1',
  size = 'lg',
  className = '',
}: MinecraftTitlePlaqueProps) {
  const HeadingTag = as;

  const titleSizeClass =
    size === 'lg'
      ? 'text-2xl sm:text-4xl md:text-5xl'
      : size === 'md'
        ? 'text-xl sm:text-3xl'
        : 'text-sm sm:text-lg';

  const subtitleSizeClass =
    size === 'lg'
      ? 'mt-2 text-xs sm:text-sm'
      : size === 'md'
        ? 'mt-1.5 text-[11px] sm:text-xs'
        : 'mt-1 text-[9px] sm:text-[10px]';

  if (variant === 'maucraft') {
    return (
      <div
        data-testid="plaque-maucraft"
        className={`pixel-art mc-oak-sign inline-flex flex-col items-center px-6 py-3.5 text-center sm:px-10 sm:py-5 ${className}`}
        style={{
          backgroundImage: OAK_SIGN_BACKGROUND,
          backgroundSize: '192px 96px',
          backgroundRepeat: 'repeat',
        }}
      >
        <HeadingTag className={`mc-gold-title leading-none tracking-wider uppercase ${titleSizeClass}`}>
          {title}
        </HeadingTag>
        {subtitle ? (
          <p className={`mc-subheader font-bold tracking-widest ${subtitleSizeClass}`}>{subtitle}</p>
        ) : null}
      </div>
    );
  }

  if (variant === 'gaia') {
    return (
      <div
        data-testid="plaque-gaia"
        className={`relative inline-flex flex-col items-center border-[3px] border-[#143d1c] bg-gradient-to-b from-[#2f6e38]/95 via-[#225229]/95 to-[#16381b]/95 px-4 py-2.5 text-center shadow-[inset_0_3px_0_rgba(167,243,208,0.28),inset_0_-3px_0_rgba(5,46,22,0.7),0_8px_20px_rgba(0,0,0,0.75)] sm:px-6 sm:py-3 ${className}`}
      >
        {/* Pixel moss corner accents */}
        <span aria-hidden="true" className="absolute -top-1.5 -left-1.5 h-3 w-3 bg-[#4ade80] border border-[#14532d]" />
        <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 h-3 w-3 bg-[#22c55e] border border-[#14532d]" />
        <span aria-hidden="true" className="absolute -bottom-1.5 -left-1.5 h-2.5 w-2.5 bg-[#16a34a] border border-[#14532d]" />
        <span aria-hidden="true" className="absolute -bottom-1.5 -right-1.5 h-2.5 w-2.5 bg-[#4ade80] border border-[#14532d]" />

        <HeadingTag className={`mc-gaia-title leading-none tracking-wider uppercase ${titleSizeClass}`}>
          {title}
        </HeadingTag>
        {subtitle ? (
          <span
            className={`border border-emerald-950/90 bg-stone-950/85 px-2.5 py-0.5 font-bold tracking-wide text-emerald-100 ${subtitleSizeClass}`}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      data-testid="plaque-helios"
      className={`relative inline-flex flex-col items-center border-[3px] border-[#3d1706] bg-gradient-to-b from-[#a05525]/95 via-[#7c3d16]/95 to-[#54270d]/95 px-4 py-2.5 text-center shadow-[inset_0_3px_0_rgba(253,230,138,0.28),inset_0_-3px_0_rgba(45,15,4,0.7),0_8px_20px_rgba(0,0,0,0.75)] sm:px-6 sm:py-3 ${className}`}
    >
      {/* Pixel copper rivet corner accents */}
      <span aria-hidden="true" className="absolute top-1 left-1 h-2 w-2 bg-[#f59e0b] border border-[#431407]" />
      <span aria-hidden="true" className="absolute top-1 right-1 h-2 w-2 bg-[#f59e0b] border border-[#431407]" />
      <span aria-hidden="true" className="absolute bottom-1 left-1 h-2 w-2 bg-[#d97706] border border-[#431407]" />
      <span aria-hidden="true" className="absolute bottom-1 right-1 h-2 w-2 bg-[#d97706] border border-[#431407]" />

      <HeadingTag className={`mc-helios-title leading-none tracking-wider uppercase ${titleSizeClass}`}>
        {title}
      </HeadingTag>
      {subtitle ? (
        <span
          className={`border border-amber-950/90 bg-stone-950/85 px-2.5 py-0.5 font-bold tracking-wide text-amber-100 ${subtitleSizeClass}`}
        >
          {subtitle}
        </span>
      ) : null}
    </div>
  );
}
