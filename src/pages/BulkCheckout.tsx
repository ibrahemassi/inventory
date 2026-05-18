import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { inventoryService } from '../services/inventory';
import { useInventory } from '../hooks/useInventory';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingCart, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  Package,
  FileText,
  Search,
  X,
  ChevronRight
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Product, ProductVariant } from '../types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function BulkCheckout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, addToCart, updateQuantity, removeFromCart, clearCart, totalItems } = useCart();
  const { products, loading: productsLoading } = useInventory();
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productVariants, setProductVariants] = useState<ProductVariant[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProducts = searchQuery.trim() === '' 
    ? [] 
    : products.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
      ).slice(0, 8);

  const handleSelectProduct = async (product: Product) => {
    setSelectedProduct(product);
    setSearchQuery('');
    setShowResults(false);
    setLoadingVariants(true);
    try {
      const variants = await inventoryService.getVariantsByProduct(product.id);
      setProductVariants(variants);
    } catch (err) {
      toast.error('Failed to load variants');
    } finally {
      setLoadingVariants(false);
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;
    
    setIsSubmitting(true);
    const loadingToast = toast.loading('Processing bulk checkout...');
    
    try {
      const checkoutItems = items.map(item => ({
        variantId: item.variantId,
        quantity: item.quantity
      }));
      
      await inventoryService.bulkCheckout(checkoutItems, user?.email || 'Unknown', notes);
      
      toast.success('Bulk checkout successful!', { id: loadingToast });
      clearCart();
      navigate('/history');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bulk checkout failed';
      toast.error(msg, { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-gray-600" />
        </button>
        <div>
          <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tight">Bulk Checkout</h1>
          <p className="text-sm text-gray-500 font-bold uppercase tracking-widest mt-1">
            Search products and confirm your selection
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Search & Item List */}
        <div className="lg:col-span-2 space-y-6">
          {/* Search Bar */}
          <div className="relative" ref={searchRef}>
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
              <input
                type="text"
                placeholder="Search products to add..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowResults(true);
                }}
                onFocus={() => setShowResults(true)}
                className="w-full pl-12 pr-4 py-4 bg-white border-2 border-gray-100 rounded-2xl shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all font-bold text-gray-900"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full text-gray-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Search Results Dropdown */}
            {showResults && filteredProducts.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-2">
                  {filteredProducts.map(product => (
                    <button
                      key={product.id}
                      onClick={() => handleSelectProduct(product)}
                      className="w-full flex items-center gap-4 p-3 hover:bg-blue-50 rounded-xl transition-colors text-left group"
                    >
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                        {product.image_url ? (
                          <img src={product.image_url} alt="" className="w-full h-full object-cover rounded-lg" />
                        ) : (
                          <Package className="w-5 h-5" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-gray-900 uppercase tracking-tight truncate">{product.name}</p>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{product.category}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-blue-500 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Selected Product Variants */}
          {selectedProduct && (
            <div className="bg-white rounded-2xl shadow-sm border-2 border-blue-100 overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-4 bg-blue-50/50 border-b border-blue-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-tight">Add Variants: {selectedProduct.name}</h3>
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Select brand/size to add to cart</p>
                  </div>
                </div>
                <button onClick={() => setSelectedProduct(null)} className="p-2 hover:bg-blue-100 rounded-full text-blue-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {loadingVariants ? (
                  <div className="col-span-full py-8 flex flex-col items-center justify-center text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest">Loading variants...</p>
                  </div>
                ) : productVariants.length > 0 ? (
                  productVariants.map(variant => {
                    const isInCart = items.some(item => item.variantId === variant.id);
                    return (
                      <button
                        key={variant.id}
                        onClick={() => addToCart(variant, selectedProduct)}
                        disabled={variant.total_quantity === 0}
                        className={cn(
                          "flex items-center justify-between p-3 rounded-xl border transition-all text-left group",
                          isInCart 
                            ? "bg-emerald-50 border-emerald-200" 
                            : "bg-white border-gray-100 hover:border-blue-300 hover:shadow-md",
                          variant.total_quantity === 0 && "opacity-50 grayscale cursor-not-allowed"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-gray-900 uppercase tracking-tight truncate">{variant.brand}</p>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{variant.size_label}</p>
                        </div>
                        <div className="text-right flex items-center gap-3">
                          <div className="text-right">
                            <p className={cn("text-xs font-black", variant.total_quantity < 5 ? "text-red-600" : "text-gray-900")}>
                              {variant.total_quantity}
                            </p>
                            <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Stock</p>
                          </div>
                          <div className={cn(
                            "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                            isInCart ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-400 group-hover:bg-blue-600 group-hover:text-white"
                          )}>
                            {isInCart ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          </div>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="col-span-full py-8 text-center text-gray-400">
                    <p className="text-[10px] font-black uppercase tracking-widest italic">No variants available</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Cart Items List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Checkout List ({totalItems} products)</h3>
              {totalItems > 0 && (
                <button 
                  onClick={() => {
                    if (window.confirm('Clear all items from cart?')) clearCart();
                  }}
                  className="text-[10px] text-red-600 font-black uppercase tracking-widest hover:underline"
                >
                  Clear Cart
                </button>
              )}
            </div>
            
            {totalItems === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ShoppingCart className="w-8 h-8 text-gray-200" />
                </div>
                <p className="text-sm font-black text-gray-400 uppercase tracking-tight">Your checkout list is empty</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Search above to add products</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {items.map((item) => (
                  <div key={item.variantId} className="p-4 flex items-center gap-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <Link to={`/inventory/${item.productId}`} className="text-sm font-black text-gray-900 uppercase tracking-tight hover:text-blue-600 truncate block">
                        {item.productName}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{item.brand}</span>
                        <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{item.size}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex items-center bg-gray-100 rounded-lg p-1">
                      <button 
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="p-1 hover:bg-white rounded transition-colors text-gray-500"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input 
                        type="number"
                        min="1"
                        max={item.maxAvailable}
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.variantId, parseInt(e.target.value) || 0)}
                        className="w-12 text-center text-xs font-black text-gray-900 bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button 
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        className="p-1 hover:bg-white rounded transition-colors text-gray-500"
                        disabled={item.quantity >= item.maxAvailable}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                      <button 
                        onClick={() => removeFromCart(item.variantId)}
                        className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 shrink-0" />
            <p className="text-xs text-blue-700 font-medium leading-relaxed">
              <span className="font-black uppercase tracking-widest mr-1">FEFO Logic:</span>
              The system will automatically deduct stock from the oldest batches first for each variant in your list.
            </p>
          </div>
        </div>

        {/* Right: Summary & Action */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-24">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 border-b pb-2">Checkout Summary</h3>
            
            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-tight">Total Products</span>
                <span className="text-sm font-black text-gray-900">{totalItems}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-tight">Total Units to Remove</span>
                <span className="text-sm font-black text-blue-600">{totalUnits}</span>
              </div>
              
              <div className="pt-6 border-t border-gray-100">
                <label className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest mb-2">
                  <FileText className="w-3 h-3 text-blue-500" />
                  Reason for Checkout
                </label>
                <textarea 
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full border-2 border-gray-100 rounded-xl p-3 text-sm font-medium focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition-all resize-none"
                  rows={4}
                  placeholder="e.g. Sales, Damaged, Expired, Internal use..."
                />
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isSubmitting || totalItems === 0}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm Checkout
                </>
              )}
            </button>
            
            <p className="text-[9px] text-gray-400 font-bold uppercase text-center mt-4 tracking-tighter">
              By clicking confirm, you agree to deduct {totalUnits} units from inventory.
            </p>
          </div>
          
          {/* Quick List of products in summary */}
          {totalItems > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <h4 className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">Items in this checkout</h4>
              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                {items.map(item => (
                  <div key={item.variantId} className="flex justify-between items-center gap-2">
                    <span className="text-[10px] font-bold text-gray-700 truncate uppercase">{item.productName} ({item.brand})</span>
                    <span className="text-[10px] font-black text-blue-600 shrink-0">x{item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
