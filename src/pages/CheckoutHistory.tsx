import { useState, useEffect, useCallback } from 'react'
import { inventoryService } from '../services/inventory'
import { History, Calendar, User, FileText, Loader2, RefreshCw, Filter, X, ArrowDownCircle, ArrowUpCircle, Package, Layers } from 'lucide-react'
import type { InventoryHistory } from '../types'
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function CheckoutHistory() {
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [type, setType] = useState<'check-in' | 'check-out' | ''>('')

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true)
      const data = await inventoryService.getHistory(
        startDate || undefined,
        endDate || undefined,
        (type as 'check-in' | 'check-out') || undefined
      )
      setHistory(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch history')
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate, type])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const clearFilters = () => {
    setStartDate('')
    setEndDate('')
    setType('')
  }

  if (loading && history.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Transaction History</h1>
          <p className="mt-1 text-sm text-gray-500 font-medium">
            A detailed log of all stock movements across products and variants.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button
            onClick={fetchHistory}
            className="inline-flex items-center px-4 py-2 border border-gray-200 shadow-sm text-xs font-semibold uppercase tracking-wider rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-all active:scale-95"
          >
            <RefreshCw className={cn("mr-2 w-4 h-4 text-blue-500", loading && "animate-spin")} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
              Start Date
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold text-gray-700"
              />
            </div>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
              End Date
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold text-gray-700"
              />
            </div>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
              Type
            </label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="block w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold text-gray-700 appearance-none bg-white cursor-pointer"
              >
                <option value="">All Types</option>
                <option value="check-in">Check-in</option>
                <option value="check-out">Check-out</option>
              </select>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {(startDate || endDate || type) && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg text-red-500 hover:bg-red-50 transition-all"
              >
                <X className="mr-1.5 w-4 h-4" />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-xl">
          <p className="text-sm text-red-700 font-semibold">Error: {error}</p>
        </div>
      )}

      <div className="bg-white shadow-sm overflow-hidden rounded-xl border border-gray-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Product / Variant</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Qty</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">User</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Details</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400 italic text-sm font-medium">
                    No history found matching your criteria.
                  </td>
                </tr>
              ) : (
                history.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                        record.type === 'check-in' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-blue-50 text-blue-700 border-blue-100'
                      )}>
                        {record.type === 'check-in' ? (
                          <ArrowDownCircle className="w-3 h-3" />
                        ) : (
                          <ArrowUpCircle className="w-3 h-3" />
                        )}
                        {record.type === 'check-in' ? 'Check-in' : 'Check-out'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white transition-colors border border-transparent group-hover:border-gray-100">
                          <Package className="w-4 h-4 text-gray-400 group-hover:text-blue-500" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-gray-900 uppercase tracking-tight">
                            {record.product_variants?.products?.name || 'Unknown Product'}
                          </div>
                          <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-widest">
                            {record.product_variants?.brand} • {record.product_variants?.size_label}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      {record.quantity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-[10px] text-gray-600 font-bold uppercase tracking-widest">
                        <User className="w-3 h-3 mr-1.5 text-gray-400" />
                        {record.performed_by.split('@')[0]}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-[10px] text-gray-500 font-bold uppercase">
                        {new Date(record.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-[9px] text-gray-400 font-medium">
                        {new Date(record.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {record.expiration_snapshot && (
                          <div className="flex items-center gap-1 text-[9px] font-bold text-amber-600 uppercase tracking-wider">
                            <Calendar className="w-2.5 h-2.5" />
                            Exp: {new Date(record.expiration_snapshot).toLocaleDateString()}
                          </div>
                        )}
                        {record.notes && (
                          <div className="flex items-start text-[10px] text-gray-400 font-medium max-w-xs truncate" title={record.notes}>
                            <FileText className="w-2.5 h-2.5 mr-1 mt-0.5 shrink-0 opacity-50" />
                            {record.notes}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
