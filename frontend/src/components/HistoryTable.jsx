import { Link } from 'react-router-dom'
import { useLang } from '../i18nContext'
import { formatConfidencePct } from '../utils/formatConfidence'

export default function HistoryTable({ items, onDelete }) {
  const { t, lang } = useLang()
  const isBn = lang === 'bn'

  return (
    <div className="relative w-full max-w-full overflow-x-auto rounded-2xl border border-[#DFE6EF] bg-white shadow-xs dark:border-[#2A3C53] dark:bg-[#142238]">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead className="border-b border-[#DFE6EF] bg-[#F5F7FB] text-xs font-semibold uppercase tracking-wide text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
          <tr>
            <th scope="col" className="px-4 py-3.5">{t('history.colDate')}</th>
            <th scope="col" className="px-4 py-3.5">{t('history.colNews')}</th>
            <th scope="col" className="px-4 py-3.5">{t('history.colPrediction')}</th>
            <th scope="col" className="px-4 py-3.5">{t('history.colScore')}</th>
            <th scope="col" className="relative px-4 py-3.5 text-right"><span className="sr-only">{t('history.colActions')}</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DFE6EF] dark:divide-[#2A3C53]">
          {items.map((item) => (
            <tr key={item.id} className="transition-colors hover:bg-[#EAF7F8]/40 dark:hover:bg-[#1A2B42]/70">
              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#63748A] tabular-nums dark:text-[#A4B3C5]">
                {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
              </td>
              <td className="max-w-xs px-4 py-3.5">
                <p className="truncate font-bengali font-medium text-[#172B43] dark:text-[#EDF3FA]">{item.headline || '—'}</p>
                <p className="truncate font-bengali text-xs text-[#63748A] dark:text-[#8EA0B5]">{item.text_excerpt || ''}</p>
              </td>
              <td className="px-4 py-3.5">
                <span
                  className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${
                    item.prediction === 'fake_like'
                      ? 'border-[#B84F55]/30 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#F07178]/15 dark:text-[#F07178]'
                      : 'border-[#25866E]/25 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#34C79B]/15 dark:text-[#34C79B]'
                  }`}
                >
                  {item.display_label || item.prediction}
                </span>
              </td>
              <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
                {formatConfidencePct(item.model_score)}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-semibold">
                <Link
                  to={`/result/${item.id}`}
                  aria-label={isBn ? 'দেখুন · View' : 'View'}
                  className="mr-3 text-[#167C83] hover:underline dark:text-[#42C8D3]"
                >
                  {t('history.view')}
                </Link>
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="text-[#B84F55] hover:underline dark:text-[#F07178]"
                  >
                    {t('history.delete')}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
