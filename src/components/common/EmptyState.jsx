export default function EmptyState({ icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 text-2xl">
        {icon || '📭'}
      </div>
      <div className="space-y-1">
        <p className="text-sm font-bold text-neutral-700">{title}</p>
        {message && <p className="text-xs text-gray-400 max-w-xs">{message}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
