import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

export default function NotFound() {
  const { t } = useLang()
  return (
    <div>
      <PageHeader title={t('notFound.title')} subtitle={t('notFound.subtitle')} />
      <Link to="/" className="font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]">
        {t('notFound.backHome')}
      </Link>
    </div>
  )
}
