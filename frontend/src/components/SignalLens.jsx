import { useLang } from '../i18nContext'

/**
 * News Intelligence Signal Lens — signature optical focal visual crafted strictly
 * with layered CSS glass refraction, inclined orbital tracks, and a calm scanning
 * pulse. Simplifies gracefully on small viewports and honors prefers-reduced-motion.
 */
export default function SignalLens({ variant = 'hero', decorative = false, className = '' }) {
  const { t } = useLang()
  const isCompact = variant === 'compact'

  return (
    <div
      className={`bng-lens-scene ${isCompact ? 'bng-lens-scene--compact' : ''} ${className}`.trim()}
      data-testid="signal-lens"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={
        decorative
          ? undefined
          : t('lens.ariaLabel')
      }
    >
      <div className="bng-lens-ambient" aria-hidden="true" />
      <div className="bng-lens-shadow" aria-hidden="true" />
      <div className="bng-lens-halo bng-halo-outer" aria-hidden="true" />
      <div className="bng-lens-halo bng-halo-dashed" aria-hidden="true" />

      <div className="bng-orbit bng-orbit-one" aria-hidden="true">
        <span className="bng-orbit-node -top-1 left-1/4" />
      </div>
      <div className="bng-orbit bng-orbit-two" aria-hidden="true">
        <span className="bng-orbit-node right-[14%] top-[22%] !bg-[#5978D8] dark:!bg-[#8097FF]" />
      </div>

      <div className="bng-lens-core" aria-hidden="true">
        <div className="bng-lens-rim" />
        <div className="bng-lens-glass">
          <div className="bng-lens-reflection" />
          <div className="bng-lens-beam" />
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="font-bengali text-2xl font-bold tracking-tight text-[#167C83] dark:text-[#42C8D3] sm:text-3xl">
              বা
            </span>
            {!isCompact && (
              <span className="mt-0.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#172B43]/80 dark:text-[#EDF3FA]/85">
                {t('lens.coreLabel')}
              </span>
            )}
          </div>
        </div>
      </div>

      {!isCompact && (
        <>
          <div className="bng-lens-badge left-2 top-[13%] sm:left-0" aria-hidden="true">
            <span className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#167C83] dark:text-[#42C8D3]">
              {t('lens.moduleABadge')}
            </span>
            <span className="mt-0.5 block font-bengali text-xs font-semibold text-[#172B43] dark:text-[#EDF3FA]">
              {t('lens.moduleALabel')}
            </span>
          </div>

          <div className="bng-lens-badge bottom-[15%] right-2 sm:right-0" aria-hidden="true">
            <span className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#8471D8] dark:text-[#9B86F5]">
              {t('lens.moduleBBadge')}
            </span>
            <span className="mt-0.5 block font-bengali text-xs font-semibold text-[#172B43] dark:text-[#EDF3FA]">
              {t('lens.moduleBLabel')}
            </span>
          </div>
        </>
      )}
    </div>
  )
}
