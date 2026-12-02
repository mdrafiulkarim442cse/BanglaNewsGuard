import { Link } from 'react-router-dom'

export default function HistoryTable({ items, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Date</th>
            <th scope="col" className="px-4 py-3 font-medium">News</th>
            <th scope="col" className="px-4 py-3 font-medium">Prediction</th>
            <th scope="col" className="px-4 py-3 font-medium">Score</th>
            <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-slate-50">
              <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
              </td>
              <td className="max-w-xs px-4 py-3">
                <p className="font-medium text-slate-900 truncate">{item.headline || '—'}</p>
                <p className="truncate text-slate-500">{item.text_excerpt || ''}</p>
              </td>
              <td className="px-4 py-3">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                  item.prediction === 'fake_like' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {item.display_label || item.prediction}
                </span>
              </td>
              <td className="px-4 py-3 font-medium">
                {item.model_score != null ? `${Math.round(item.model_score * 100)}%` : '—'}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <Link to={`/result/${item.id}`} className="mr-3 font-medium text-indigo-600 hover:text-indigo-800">View</Link>
                {onDelete && (
                  <button onClick={() => onDelete(item.id)} className="font-medium text-red-600 hover:text-red-800">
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
