import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useInventory } from '../hooks/useInventory';
import { useAuth } from '../context/AuthContext';
import { inventoryService } from '../services/inventory';
import type { Category, Product } from '../types';
import { 
  Search, 
  Filter, 
  AlertTriangle, 
  Loader2, 
  Plus,
  ArrowUpDown,
  Tag,
  Calendar,
  Layers,
  ChevronRight,
  X,
  SlidersHorizontal
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type SortField = 'name' | 'total_quantity' | 'earliest_expiration' | 'created_at';
type SortOrder = 'asc' | 'desc';

export function InventoryList() {
  const { user } = useAuth();
  const [categoryFilter, setCategoryFilter] = useState<Category | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [tagFilter, setTagFilter] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  const { products, loading, error } = useInventory(categoryFilter || undefined);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const filteredAndSortedProducts = products
    .filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesTag = !tagFilter || product.tags?.some(t => t.toLowerCase().includes(tagFilter.toLowerCase()));
      return matchesSearch && matchesTag;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'total_quantity') {
        comparison = (a.total_quantity || 0) - (b.total_quantity || 0);
      } else if (sortField === 'earliest_expiration') {
        comparison = (a.earliest_expiration || '9999').localeCompare(b.earliest_expiration || '9999');
      } else if (sortField === 'created_at') {
        comparison = a.created_at.localeCompare(b.created_at);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const clearFilters = () => {
    setSearchTerm('');
    setTagFilter('');
    setCategoryFilter('');
  };

  if (loading && products.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-gray-500 animate-pulse font-black uppercase tracking-widest text-xs">Loading products...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tight">Product Inventory</h1>
          <p className="mt-1 text-sm text-gray-500 font-medium">
            Manage your products, variants, and stock batches.
          </p>
        </div>
        <Link
          to="/add-item"
          className="mt-4 sm:mt-0 flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-200 hover:bg-blue-700 hover:-translate-y-0.5 transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
      </div>

      {/* Modern Filter Card */}
      <div className="bg-white shadow-sm rounded-2xl mb-8 border border-gray-100 overflow-hidden">
        <div className="p-4 sm:p-6 space-y-4">
          {/* Primary Search Row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by product name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 font-bold text-sm transition-all placeholder:text-gray-400"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button 
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={cn(
                "flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all border",
                showAdvancedFilters 
                  ? "bg-gray-900 text-white border-gray-900" 
                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
              )}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
          </div>

          {/* Advanced Filters (Collapsible) */}
          <div className={cn(
            "grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-hidden transition-all duration-300",
            showAdvancedFilters ? "max-h-40 opacity-100 pt-2" : "max-h-0 opacity-0"
          )}>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Category</label>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as Category | '')}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 font-bold text-sm appearance-none cursor-pointer"
                >
                  <option value="">All Categories</option>
                  <option value="food">Food</option>
                  <option value="cleaning">Cleaning</option>
                  <option value="essentials">Essentials</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tags</label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Filter by tag..."
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sorting Bar */}
        <div className="bg-gray-50/50 px-4 sm:px-6 py-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap mr-2">Sort by:</span>
            {[
              { label: 'Name', field: 'name' as SortField },
              { label: 'Stock', field: 'total_quantity' as SortField },
              { label: 'Exp', field: 'earliest_expiration' as SortField },
              { label: 'Newest', field: 'created_at' as SortField },
            ].map((s) => (
              <button
                key={s.field}
                onClick={() => handleSort(s.field)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border",
                  sortField === s.field 
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm" 
                    : "bg-white text-gray-500 border-gray-200 hover:border-gray-300 hover:text-gray-700"
                )}
              >
                <div className="flex items-center gap-1.5">
                  {s.label}
                  {sortField === s.field && (
                    <ArrowUpDown className={cn("w-3 h-3", sortOrder === 'desc' && "rotate-180")} />
                  )}
                </div>
              </button>
            ))}
          </div>
          
          {(searchTerm || tagFilter || categoryFilter) && (
            <button 
              onClick={clearFilters}
              className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:text-red-700 flex items-center gap-1 self-end sm:self-auto"
            >
              <X className="w-3 h-3" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-xl">
          <p className="text-sm text-red-700 font-bold">Error: {error.message}</p>
        </div>
      )}

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAndSortedProducts.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-gray-200">
            <div className="p-4 bg-gray-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Layers className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-gray-900 font-black uppercase tracking-tight">No products found</h3>
            <p className="text-gray-500 text-sm font-medium mt-1">Try adjusting your filters or search terms.</p>
            <button 
              onClick={clearFilters}
              className="mt-6 text-blue-600 font-black uppercase text-[10px] tracking-widest hover:underline"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          filteredAndSortedProducts.map((product) => (
            <Link 
              key={product.id} 
              to={`/inventory/${product.id}`}
              className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-xl hover:border-blue-200 transition-all group"
            >
              <div className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-50 rounded-xl group-hover:bg-blue-50 transition-colors">
                      <Layers className="w-5 h-5 text-gray-400 group-hover:text-blue-500" />
                    </div>
                    <div>
                      <h3 className="font-black text-gray-900 uppercase tracking-tight group-hover:text-blue-600 transition-colors">
                        {product.name}
                      </h3>
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        {product.category}
                      </span>
                    </div>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-full opacity-0 group-hover:opacity-100 group-hover:bg-blue-50 transition-all">
                    <ChevronRight className="w-4 h-4 text-blue-500" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-gray-50 rounded-xl p-3 border border-transparent group-hover:border-gray-100 transition-all">
                    <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Stock</span>
                    <div className="flex items-baseline gap-1">
                      <span className={cn(
                        "text-xl font-black",
                        (product.total_quantity || 0) < 5 ? "text-red-600" : "text-gray-900"
                      )}>
                        {product.total_quantity || 0}
                      </span>
                      <span className="text-[9px] font-bold text-gray-500 uppercase">Units</span>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 border border-transparent group-hover:border-gray-100 transition-all">
                    <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Variants</span>
                    <div className="text-xl font-black text-gray-900">
                      {product.variant_count || 0}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex flex-wrap gap-1">
                    {product.tags?.slice(0, 2).map(tag => (
                      <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-md text-[9px] font-black uppercase border border-gray-200">
                        {tag}
                      </span>
                    ))}
                  </div>
                  
                  {product.earliest_expiration && (
                    <div className={cn(
                      "flex items-center gap-1 text-[10px] font-black uppercase tracking-tight",
                      new Date(product.earliest_expiration) < new Date() ? "text-red-600" : "text-amber-600"
                    )}>
                      <Calendar className="w-3 h-3" />
                      Exp: {new Date(product.earliest_expiration).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Low Stock Indicator Bar */}
              {(product.total_quantity || 0) < 5 && (
                <div className="h-1.5 bg-red-500 w-full"></div>
              )}
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
