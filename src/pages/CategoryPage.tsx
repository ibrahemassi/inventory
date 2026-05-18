import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useInventory } from '../hooks/useInventory';
import { 
  Search, 
  Loader2, 
  ArrowLeft,
  Layers,
  ChevronRight,
  Calendar,
  Tag,
  ArrowUpDown
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type SortField = 'name' | 'total_quantity' | 'earliest_expiration';
type SortOrder = 'asc' | 'desc';

export function CategoryPage() {
  const { category } = useParams<{ category: string }>();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  
  const { products, loading, error } = useInventory(category);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const filteredAndSortedProducts = products
    .filter(product => product.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'total_quantity') {
        comparison = (a.total_quantity || 0) - (b.total_quantity || 0);
      } else if (sortField === 'earliest_expiration') {
        comparison = (a.earliest_expiration || '9999').localeCompare(b.earliest_expiration || '9999');
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  if (loading && products.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-gray-500 animate-pulse">Loading {category}...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <Link
          to="/inventory"
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tight">{category}</h1>
          <p className="text-gray-500 font-medium">Browse all products in this category.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 shadow rounded-lg mb-6 space-y-4 border border-gray-200">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder={`Search ${category}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 sm:text-sm font-medium"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Name', field: 'name' as SortField },
              { label: 'Stock', field: 'total_quantity' as SortField },
              { label: 'Exp', field: 'earliest_expiration' as SortField },
            ].map((s) => (
              <button
                key={s.field}
                onClick={() => handleSort(s.field)}
                className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-1 border",
                  sortField === s.field 
                    ? "bg-blue-600 text-white border-blue-600" 
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                )}
              >
                {s.label}
                {sortField === s.field && (
                  <ArrowUpDown className={cn("w-3 h-3", sortOrder === 'desc' && "rotate-180")} />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
          <p className="text-sm text-red-700 font-bold">Error: {error.message}</p>
        </div>
      )}

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAndSortedProducts.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-white rounded-xl border border-dashed border-gray-300">
            <Layers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-bold">No products found in this category.</p>
          </div>
        ) : (
          filteredAndSortedProducts.map((product) => (
            <Link 
              key={product.id} 
              to={`/inventory/${product.id}`}
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md hover:border-blue-200 transition-all group"
            >
              <div className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-blue-50 transition-colors">
                      <Layers className="w-5 h-5 text-gray-400 group-hover:text-blue-500" />
                    </div>
                    <div>
                      <h3 className="font-black text-gray-900 uppercase tracking-tight group-hover:text-blue-600 transition-colors">
                        {product.name}
                      </h3>
                      <div className="flex gap-1 mt-0.5">
                        {product.tags?.slice(0, 2).map(tag => (
                          <span key={tag} className="text-[8px] font-black text-gray-400 uppercase tracking-widest">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-blue-500 transition-all group-hover:translate-x-1" />
                </div>

                <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                  <div>
                    <span className="block text-[9px] font-black text-gray-400 uppercase mb-0.5">Total Stock</span>
                    <div className="flex items-baseline gap-1">
                      <span className={cn(
                        "text-lg font-black",
                        (product.total_quantity || 0) < 5 ? "text-red-600" : "text-gray-900"
                      )}>
                        {product.total_quantity || 0}
                      </span>
                      <span className="text-[9px] font-bold text-gray-500 uppercase">Units</span>
                    </div>
                  </div>
                  
                  {product.earliest_expiration && (
                    <div className="text-right">
                      <span className="block text-[9px] font-black text-gray-400 uppercase mb-0.5">Earliest Exp</span>
                      <div className={cn(
                        "flex items-center gap-1 text-[10px] font-black uppercase",
                        new Date(product.earliest_expiration) < new Date() ? "text-red-600" : "text-amber-600"
                      )}>
                        <Calendar className="w-3 h-3" />
                        {new Date(product.earliest_expiration).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
