import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'

export default function NotFound() {
  return (
    <div>
      <PageHeader title="Page not found" subtitle="The page you asked for does not exist." />
      <Link to="/" className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">← Back to Home</Link>
    </div>
  )
}
