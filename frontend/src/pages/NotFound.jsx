import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

export default function NotFound() {
  const { t } = useLang()
  return (
    <div>
      <PageHeader title="Page not found" subtitle={t('notfound.subtitle')} />
      <Link to="/" className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">{t('common.backHome')}</Link>
    </div>
  )
}
