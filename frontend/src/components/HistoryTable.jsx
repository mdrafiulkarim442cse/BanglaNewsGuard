import { Link } from 'react-router-dom'
import { formatConfidencePct } from '../utils/formatConfidence'

export default function HistoryTable({ items, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Date</th>
            <th scope="col" className="px-4 py-3 font-medium">News</th>
            <th scope="col" className="px-4 py-3 font-medium">Prediction</th>
            <th scope="col" className="px-4 py-3 font-medium">Score</th>
            <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
              <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">
                {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
              </td>
              <td className="max-w-xs px-4 py-3">
                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{item.headline || '—'}</p>
                <p className="truncate text-slate-500 dark:text-slate-400">{item.text_excerpt || ''}</p>
              </td>
              <td className="px-4 py-3">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                  item.prediction === 'fake_like' ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200' : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                }`}>
                  {item.display_label || item.prediction}
                </span>
              </td>
              <td className="px-4 py-3 font-medium">
                {formatConfidencePct(item.model_score)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <Link to={`/result/${item.id}`} className="mr-3 font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300">View</Link>
                {onDelete && (
                  <button onClick={() => onDelete(item.id)} className="font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">
                    Delete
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
