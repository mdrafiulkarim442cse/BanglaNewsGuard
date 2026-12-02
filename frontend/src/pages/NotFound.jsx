import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'

export default function NotFound() {
  return (
    <div>
      <PageHeader title="Page not found" subtitle="The page you asked for does not exist." />
      <Link to="/" className="font-medium text-indigo-600 hover:text-indigo-800">← Back to Home</Link>
    </div>
  )
}
