import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Pagination from './Pagination'
import EmptyState from './EmptyState'

export default function DataTable({
  columns = [], data = [], loading = false, error = null,
  pagination, selectable = false, bulkActions = [],
  onSearch, searchPlaceholder = 'بحث...', filters,
  emptyMessage = 'لا توجد بيانات', emptyTitle = 'لا توجد نتائج',
  onRowClick, rowActions,
  sort, onSort,
}) {
  const [selected, setSelected] = useState([])

  const allSelected = data.length > 0 && selected.length === data.length
  const toggleAll = () => setSelected(allSelected ? [] : data.map(r => r.id))
  const toggleRow = (id) => setSelected(prev =>
    prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
  )

  const handleSort = (key) => {
    if (!onSort) return
    if (sort?.key === key) {
      onSort({ key, dir: sort.dir === 'asc' ? 'desc' : 'asc' })
    } else {
      onSort({ key, dir: 'desc' })
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Toolbar */}
      {(onSearch || filters || bulkActions.length > 0) && (
        <div className="px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center gap-3">
          {/* Bulk actions */}
          <AnimatePresence>
            {selected.length > 0 && bulkActions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-2"
              >
                <span className="text-xs font-bold text-neutral-700 bg-neutral-100 px-2.5 py-1 rounded-lg">
                  {selected.length} محدد
                </span>
                {bulkActions.map(a => (
                  <button key={a.label}
                    onClick={() => { a.action(selected); setSelected([]) }}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${a.variant === 'danger' ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-neutral-900 text-white hover:bg-black'}`}
                  >
                    {a.label}
                  </button>
                ))}
                <button onClick={() => setSelected([])} className="text-xs text-gray-400 hover:text-gray-600">إلغاء</button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Search */}
          {onSearch && selected.length === 0 && (
            <div className="relative">
              <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
              <input
                type="text" dir="rtl" placeholder={searchPlaceholder}
                onChange={e => onSearch(e.target.value)}
                className="pr-9 pl-3 py-2 text-xs border border-gray-200 rounded-xl w-56 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
              />
            </div>
          )}

          {/* Custom filters slot */}
          {filters && selected.length === 0 && <div className="flex items-center gap-2">{filters}</div>}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/80">
              {selectable && (
                <th className="w-10 pl-4 py-3">
                  <input type="checkbox" checked={allSelected} onChange={toggleAll}
                    className="w-4 h-4 rounded accent-neutral-900 cursor-pointer" />
                </th>
              )}
              {columns.map(col => (
                <th key={col.key}
                  style={{ width: col.width }}
                  className={`px-4 py-3 text-[11px] font-bold text-gray-500 whitespace-nowrap ${col.sortable && onSort ? 'cursor-pointer select-none hover:text-neutral-900 transition-colors' : ''} ${col.align === 'center' ? 'text-center' : col.align === 'left' ? 'text-left' : 'text-right'}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    {col.sortable && onSort && sort?.key === col.key && (
                      <span className="text-neutral-900">{sort.dir === 'asc' ? '↑' : '↓'}</span>
                    )}
                    {col.label}
                  </span>
                </th>
              ))}
              {rowActions && <th className="w-24 px-4 py-3 text-[11px] font-bold text-gray-500 text-center">الإجراءات</th>}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-50">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {selectable && <td className="pl-4 py-3.5"><div className="w-4 h-4 rounded bg-gray-100 animate-pulse" /></td>}
                  {columns.map(col => (
                    <td key={col.key} className="px-4 py-3.5">
                      <div className="h-3 rounded bg-gray-100 animate-pulse" style={{ width: `${60 + Math.random() * 40}%` }} />
                    </td>
                  ))}
                  {rowActions && <td className="px-4 py-3.5"><div className="h-3 w-16 rounded bg-gray-100 animate-pulse mx-auto" /></td>}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)}>
                  <EmptyState title={emptyTitle} message={emptyMessage} />
                </td>
              </tr>
            ) : (
              data.map((row, ri) => (
                <motion.tr
                  key={row.id ?? ri}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: ri * 0.03, duration: 0.25 }}
                  onClick={() => onRowClick?.(row)}
                  className={`hover:bg-gray-50/60 transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${selected.includes(row.id) ? 'bg-blue-50/40' : ''}`}
                >
                  {selectable && (
                    <td className="pl-4 py-3.5" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.includes(row.id)} onChange={() => toggleRow(row.id)}
                        className="w-4 h-4 rounded accent-neutral-900 cursor-pointer" />
                    </td>
                  )}
                  {columns.map(col => (
                    <td key={col.key} className={`px-4 py-3.5 ${col.align === 'center' ? 'text-center' : col.align === 'left' ? 'text-left' : 'text-right'}`}>
                      {col.render ? col.render(row[col.key], row) : (
                        <span className="text-sm text-neutral-700">{row[col.key] ?? '—'}</span>
                      )}
                    </td>
                  ))}
                  {rowActions && (
                    <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
                        {rowActions(row).map(action => (
                          <button key={action.label}
                            onClick={action.onClick}
                            title={action.label}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors text-xs ${action.variant === 'danger' ? 'hover:bg-red-100 text-red-500' : 'hover:bg-gray-100 text-gray-500'}`}
                          >
                            {action.icon}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="px-5 py-3.5 border-t border-gray-100">
          <Pagination {...pagination} />
        </div>
      )}
    </div>
  )
}
