import { useInventory } from '../hooks/useInventory'
import { inventoryService } from '../services/inventory'
import { useState, useEffect } from 'react'
import {
  Package,
  AlertTriangle,
  TrendingDown,
  Clock,
  ArrowRight,
  PlusCircle,
  List,
  History,
  Loader2,
  Layers,
  Calendar
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { InventoryHistory } from '../types'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const DASHBOARD_CACHE_KEY = 'inv_manager_dashboard_recent_v2';

export function Dashboard() {
  const { products, loading: productsLoading } = useInventory()
  const [recentActivity, setRecentActivity] = useState<any[]>(() => {
    const cached = localStorage.getItem(DASHBOARD_CACHE_KEY);
    return cached ? JSON.parse(cached) : [];
  });
  const [historyLoading, setHistoryLoading] = useState(!localStorage.getItem(DASHBOARD_CACHE_KEY));

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const data = await inventoryService.getRecentHistory(5);
        setRecentActivity(data)
        localStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(data));
      } catch (err) {
        console.error('Failed to fetch recent history', err)
      } finally {
        setHistoryLoading(false)
      }
    }
    fetchRecent()
  }, [])

  const totalProducts = products.length
  const totalVariants = products.reduce((sum, p) => sum + (p.variant_count || 0), 0)
  
  // Low stock = products where total quantity < 5
  const lowStockProducts = products.filter(p => (p.total_quantity || 0) < 5)
  
  // Expiring soon = products with expiration in next 30 days
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  
  const expiringSoon = products.filter(p => 
    p.earliest_expiration && 
    new Date(p.earliest_expiration) <= thirtyDaysFromNow &&
    new Date(p.earliest_expiration) >= new Date()
  );

  if (productsLoading && products.length === 0 && recentActivity.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-gray-500 animate-pulse font-black uppercase tracking-widest text-xs">Loading dashboard...</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tight">Inventory Overview</h1>
        <p className="mt-1 text-sm text-gray-500 font-medium">
          Real-time status of your products, variants, and batches.
        </p>
      </div>

      {/* Stats Cards - Compact Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-200 p-3">
          <div className="flex items-center gap-3">
            <div className="shrink-0 bg-blue-50 rounded-lg p-2">
              <Package className="h-4 w-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <dt className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">Products</dt>
              <dd className="text-lg font-black text-gray-900">{totalProducts}</dd>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-200 p-3">
          <div className="flex items-center gap-3">
            <div className="shrink-0 bg-purple-50 rounded-lg p-2">
              <Layers className="h-4 w-4 text-purple-600" />
            </div>
            <div className="min-w-0">
              <dt className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">Variants</dt>
              <dd className="text-lg font-black text-gray-900">{totalVariants}</dd>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-200 p-3">
          <div className="flex items-center gap-3">
            <div className="shrink-0 bg-red-50 rounded-lg p-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </div>
            <div className="min-w-0">
              <dt className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">Low Stock</dt>
              <dd className="text-lg font-black text-red-600">{lowStockProducts.length}</dd>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-200 p-3">
          <div className="flex items-center gap-3">
            <div className="shrink-0 bg-amber-50 rounded-lg p-2">
              <Calendar className="h-4 w-4 text-amber-600" />
            </div>
            <div className="min-w-0">
              <dt className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">Expiring</dt>
              <dd className="text-lg font-black text-amber-600">{expiringSoon.length}</dd>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Quick Actions & Alerts */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white shadow-sm rounded-xl p-6 border border-gray-200">
            <h2 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link
                to="/add-item"
                className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-blue-50 hover:border-blue-200 transition-all group"
              >
                <div className="flex items-center">
                  <PlusCircle className="w-5 h-5 text-blue-600 mr-3" />
                  <span className="text-sm font-bold text-gray-700">Add Product</span>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </Link>
              <Link
                to="/inventory"
                className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-blue-50 hover:border-blue-200 transition-all group"
              >
                <div className="flex items-center">
                  <List className="w-5 h-5 text-blue-600 mr-3" />
                  <span className="text-sm font-bold text-gray-700">View Inventory</span>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </Link>
            </div>
          </div>

          {/* Low Stock Alert */}
          {lowStockProducts.length > 0 && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-6">
              <div className="flex items-center mb-4">
                <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
                <h2 className="text-xs font-black text-red-900 uppercase tracking-widest">Low Stock Alerts</h2>
              </div>
              <div className="space-y-3">
                {lowStockProducts.slice(0, 3).map(product => (
                  <Link key={product.id} to={`/inventory/${product.id}`} className="flex justify-between items-center text-sm group">
                    <span className="text-red-800 font-bold group-hover:underline">{product.name}</span>
                    <span className="text-red-600 font-black">{product.total_quantity || 0} left</span>
                  </Link>
                ))}
                {lowStockProducts.length > 3 && (
                  <Link to="/inventory" className="block text-[10px] font-black text-red-400 uppercase tracking-widest hover:underline pt-2">
                    + {lowStockProducts.length - 3} more products
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Expiring Soon Alert */}
          {expiringSoon.length > 0 && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-6">
              <div className="flex items-center mb-4">
                <Clock className="w-5 h-5 text-amber-600 mr-2" />
                <h2 className="text-xs font-black text-amber-900 uppercase tracking-widest">Expiring Soon</h2>
              </div>
              <div className="space-y-3">
                {expiringSoon.slice(0, 3).map(product => (
                  <Link key={product.id} to={`/inventory/${product.id}`} className="flex justify-between items-center text-sm group">
                    <span className="text-amber-800 font-bold group-hover:underline">{product.name}</span>
                    <span className="text-amber-600 font-black">
                      {new Date(product.earliest_expiration!).toLocaleDateString()}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/30">
              <h2 className="text-xs font-black text-gray-900 uppercase tracking-widest">Recent Activity</h2>
              <Link to="/history" className="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-gray-100">
              {historyLoading && recentActivity.length === 0 ? (
                <div className="p-10 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="p-10 text-center text-gray-400 font-bold italic text-sm">
                  No recent activity found.
                </div>
              ) : (
                recentActivity.map((h) => (
                  <div key={h.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "p-2 rounded-lg",
                          h.type === 'check-in' ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                        )}>
                          {h.type === 'check-in' ? <PlusCircle className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-black text-gray-900 uppercase tracking-tight">
                            {h.product_variants?.products?.name}
                          </p>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                            {h.product_variants?.brand} • {h.product_variants?.size_label}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "text-sm font-black",
                          h.type === 'check-in' ? "text-emerald-600" : "text-blue-600"
                        )}>
                          {h.type === 'check-in' ? '+' : '-'}{h.quantity}
                        </p>
                        <p className="text-[9px] text-gray-400 font-bold uppercase">
                          {new Date(h.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
