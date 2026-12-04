import { Link } from 'react-router-dom'
import { useLang } from '../i18nContext'
import {
  BRANDING,
  PROJECT_IDENTITY,
  PROTECTED_DEVELOPER_ATTRIBUTION,
} from '../config/branding'

export default function Footer() {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
  return (
    <footer
      data-testid="app-footer"
      className="mt-12 border-t border-[#DFE6EF] bg-white/80 text-[#63748A] backdrop-blur-sm dark:border-[#2A3C53] dark:bg-[#142238]/80 dark:text-[#A4B3C5]"
    >
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="max-w-lg space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-display text-base font-bold tracking-tight text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
                {isBn ? t('brand.name') : PROJECT_IDENTITY.name} {PROJECT_IDENTITY.displayVersion}
              </span>
              <span className="rounded-md border border-[#167C83]/25 bg-[#EAF7F8] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                {t('brand.fydpShortBadge')}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#172B43] dark:text-[#EDF3FA]">
              {isBn ? t('brand.projectTitle') : PROJECT_IDENTITY.title}
            </p>
            <p className="text-xs text-[#63748A] dark:text-[#A4B3C5]">
              {isBn
                ? `${t('brand.department')} · ${t('brand.institution')}`
                : `${PROJECT_IDENTITY.department} · ${PROJECT_IDENTITY.institution}`}
            </p>
          </div>

          <div className="space-y-1 text-sm sm:text-right">
            <p
              className="text-xs font-medium text-[#63748A] dark:text-[#A4B3C5]"
              data-testid="footer-credit-label"
            >
              {isBn ? t('footer.creditLabel') : PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel}
            </p>
            <p
              className="font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]"
              data-testid="footer-developer-name"
            >
              {PROTECTED_DEVELOPER_ATTRIBUTION.name}
            </p>
            <nav
              aria-label={t('footer.navAria')}
              className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 text-xs text-[#63748A] dark:text-[#A4B3C5] sm:justify-end"
            >
              <Link to="/analyze" className="transition-colors hover:text-[#167C83] dark:hover:text-[#42C8D3]">{t('footer.linkAnalyzer')}</Link>
              <Link to="/methodology" className="transition-colors hover:text-[#167C83] dark:hover:text-[#42C8D3]">{t('footer.linkMethodology')}</Link>
              <Link to="/limitations" className="transition-colors hover:text-[#167C83] dark:hover:text-[#42C8D3]">{t('footer.linkLimitations')}</Link>
              <Link to="/references" className="transition-colors hover:text-[#167C83] dark:hover:text-[#42C8D3]">{t('footer.linkReferences')}</Link>
              <Link to="/about" className="transition-colors hover:text-[#167C83] dark:hover:text-[#42C8D3]">{t('footer.linkAbout')}</Link>
              <Link to="/settings" className="transition-colors hover:text-[#167C83] dark:hover:text-[#42C8D3]">{t('footer.linkSettings')}</Link>
            </nav>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-[#DFE6EF] pt-4 text-xs text-[#63748A] tabular-nums dark:border-[#2A3C53] dark:text-[#8EA0B5] sm:flex-row sm:items-center sm:justify-between">
          <p>{isBn ? t('brand.copyright') : PROJECT_IDENTITY.copyrightNotice}</p>
          <p>
            {t('footer.datasetNotice', {
              name: BRANDING.datasetAttribution.name,
              license: BRANDING.datasetAttribution.license,
            })}
          </p>
        </div>
      </div>
    </footer>
  )
}
