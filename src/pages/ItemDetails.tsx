import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { inventoryService } from '../services/inventory';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { Product, ProductVariant, InventoryBatch, InventoryHistory } from '../types';
import { 
  ArrowLeft, 
  Loader2, 
  Upload, 
  Image as ImageIcon, 
  History, 
  Package, 
  User, 
  Calendar,
  Plus,
  Minus,
  AlertTriangle,
  Trash2,
  X,
  Search,
  ChevronDown,
  Tag,
  Layers,
  ChevronRight,
  ChevronDown as ChevronDownIcon,
  ShoppingCart,
  ShoppingCart as ShoppingCartIcon
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Helper to render dynamic icons
const DynamicIcon = ({ name, className, style }: { name: string, className?: string, style?: React.CSSProperties }) => {
  const IconComponent = (LucideIcons as any)[name];
  if (!IconComponent) return <Package className={className} style={style} />;
  return <IconComponent className={className} style={style} />;
};

const ICON_OPTIONS = [
  'Bookmark', 'CheckCircle2', 'X', 'Share2',
  'Trash2', 'Check', 'CloudDownload', 'Pencil', 'CloudOff',
  'PlusCircle', 'Repeat', 'RefreshCcw', 'ExternalLink',
  'Folder', 'FileText', 'File', 'Image', 'Scroll',
  'HandMetal', 'Puzzle', 'Settings', 'Wrench', 'Facebook', 'Instagram', 'Linkedin', 'Twitter'
];

const PRODUCT_CACHE_PREFIX = 'inv_manager_product_';

export function ItemDetails() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  
  const cacheKey = `${PRODUCT_CACHE_PREFIX}${itemId}`;
  
  const [product, setProduct] = useState<Product | null>(() => {
    const cached = localStorage.getItem(cacheKey);
    return cached ? JSON.parse(cached) : null;
  });
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [history, setHistory] = useState<InventoryHistory[]>([]);
  const [loading, setLoading] = useState(!localStorage.getItem(cacheKey));
  const [error, setError] = useState<string | null>(null);
  
  const [uploading, setUploading] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [iconSearch, setIconSearch] = useState('');
  const [iconColor, setIconColor] = useState('#fbbf24');

  // Modal states
  const [showAddVariantModal, setShowAddVariantModal] = useState(false);
  const [showAddBatchModal, setShowAddBatchModal] = useState(null); // variantId
  const [showCheckoutModal, setShowCheckoutModal] = useState(null); // variantId
  const [expandedVariants, setExpandedVariants] = useState<Set<string>>(new Set());

  const filteredIcons = ICON_OPTIONS.filter(name => 
    name.toLowerCase().includes(iconSearch.toLowerCase())
  );

  useEffect(() => {
    if (itemId) {
      loadData();
    }
  }, [itemId]);

  const loadData = async () => {
    if (!localStorage.getItem(cacheKey)) setLoading(true);
    try {
      const [productData, variantsData, historyData] = await Promise.all([
        inventoryService.getProductById(itemId!),
        inventoryService.getVariantsByProduct(itemId!),
        inventoryService.getHistoryByProduct(itemId!)
      ]);
      setProduct(productData);
      setVariants(variantsData);
      setHistory(historyData);
      localStorage.setItem(cacheKey, JSON.stringify(productData));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load product details';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const toggleVariantExpansion = (variantId: string) => {
    const newExpanded = new Set(expandedVariants);
    if (newExpanded.has(variantId)) {
      newExpanded.delete(variantId);
    } else {
      newExpanded.add(variantId);
    }
    setExpandedVariants(newExpanded);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !product) return;

    setUploading(true);
    const loadingToast = toast.loading('Uploading image...');
    try {
      const { publicUrl, filePath } = await inventoryService.uploadItemImage(file, product.id);
      const updatedProduct = await inventoryService.updateProduct(product.id, {
        image_url: publicUrl,
        image_path: filePath,
        icon_name: null
      });
      setProduct(updatedProduct);
      localStorage.setItem(cacheKey, JSON.stringify(updatedProduct));
      toast.success('Image uploaded successfully', { id: loadingToast });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload image';
      toast.error(msg, { id: loadingToast });
    } finally {
      setUploading(false);
    }
  };

  const handleIconSelect = async (iconName: string) => {
    if (!product) return;
    try {
      const updatedProduct = await inventoryService.updateProduct(product.id, {
        icon_name: iconName,
        image_url: null,
        image_path: null
      });
      setProduct(updatedProduct);
      localStorage.setItem(cacheKey, JSON.stringify(updatedProduct));
      setShowIconPicker(false);
      toast.success('Icon updated');
    } catch (err) {
      toast.error('Failed to update icon');
    }
  };

  const removeMedia = async () => {
    if (!product) return;
    try {
      const updatedProduct = await inventoryService.updateProduct(product.id, {
        icon_name: null,
        image_url: null,
        image_path: null
      });
      setProduct(updatedProduct);
      localStorage.setItem(cacheKey, JSON.stringify(updatedProduct));
      toast.success('Visual removed');
    } catch (err) {
      toast.error('Failed to remove media');
    }
  };

  if (loading && !product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error && !product) {
    return (
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <p className="text-sm text-red-700 font-bold">Error: {error || 'Product not found'}</p>
        </div>
        <button onClick={() => navigate('/inventory')} className="mt-4 text-blue-600 hover:underline flex items-center font-bold">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Inventory
        </button>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/inventory')}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-gray-600" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tight">{product.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-blue-100 text-blue-800 border border-blue-200">
                {product.category}
              </span>
              <span className="text-sm text-gray-400 font-medium">
                Product ID: <span className="font-bold text-gray-600">{product.id.slice(0, 8)}</span>
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={() => setShowAddVariantModal(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-black uppercase text-xs tracking-wider shadow-md hover:bg-blue-700 transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Variant
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Media & Info */}
        <div className="space-y-8">
          {/* Media Card */}
          <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-gray-400" />
                Product Visual
              </h3>
              {(product.image_url || product.icon_name) && (
                <button 
                  onClick={removeMedia}
                  className="text-[10px] text-red-600 hover:text-red-800 flex items-center gap-1 font-black uppercase tracking-widest"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              )}
            </div>
            <div className="p-8 flex flex-col items-center justify-center bg-white min-h-[250px] relative">
              <div className="flex-1 flex items-center justify-center w-full">
                {product.image_url ? (
                  <img 
                    src={product.image_url} 
                    alt={product.name} 
                    className="max-w-full max-h-[200px] rounded-lg shadow-sm object-contain"
                  />
                ) : product.icon_name ? (
                  <DynamicIcon name={product.icon_name} className="w-32 h-32 text-orange-400" />
                ) : (
                  <div className="text-center">
                    <Package className="w-24 h-24 text-gray-200 mx-auto" />
                    <p className="text-xs text-gray-400 mt-2 font-black uppercase tracking-widest">No visual</p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex items-center justify-center gap-3 w-full">
                <label className="flex-1 cursor-pointer bg-white px-3 py-2 rounded-lg shadow-sm border border-gray-200 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-700">
                  <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={uploading} />
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> : <Upload className="w-4 h-4 text-blue-600" />}
                  <span>Upload</span>
                </label>
                <button 
                  onClick={() => setShowIconPicker(true)}
                  className="flex-1 bg-white px-3 py-2 rounded-lg shadow-sm border border-gray-200 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-700" 
                >
                  <Plus className="w-4 h-4 text-emerald-600" />
                  <span>Icon</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tags & Description */}
          <div className="bg-white shadow rounded-lg p-6 border border-gray-200">
            <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs mb-4 flex items-center gap-2 border-b pb-2">
              <Tag className="w-4 h-4 text-blue-500" />
              Details
            </h3>
            <div className="space-y-4">
              {product.description && (
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest block mb-1">Description</span>
                  <p className="text-sm text-gray-600 font-medium leading-relaxed">{product.description}</p>
                </div>
              )}
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest block mb-1">Tags</span>
                <div className="flex flex-wrap gap-2">
                  {product.tags && product.tags.length > 0 ? (
                    product.tags.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-500 rounded text-[9px] font-black uppercase border border-gray-200">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400 italic">No tags added</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Variants & History */}
        <div className="lg:col-span-2 space-y-8">
          {/* Variants Table */}
          <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs flex items-center gap-2">
                <Layers className="w-4 h-4 text-gray-400" />
                Variants & Stock
              </h3>
            </div>
            <div className="divide-y divide-gray-100">
              {variants.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-gray-400 font-bold italic text-sm">No variants added yet.</p>
                  <button 
                    onClick={() => setShowAddVariantModal(true)}
                    className="mt-4 text-blue-600 font-black uppercase text-xs tracking-widest hover:underline"
                  >
                    + Add your first variant
                  </button>
                </div>
              ) : (
                variants.map((v) => (
                  <div key={v.id} className="group">
                    <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-4 flex-1">
                        <button 
                          onClick={() => toggleVariantExpansion(v.id)}
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                        >
                          <ChevronRight className={cn("w-4 h-4 text-gray-400 transition-transform", expandedVariants.has(v.id) && "rotate-90")} />
                        </button>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-gray-900 uppercase tracking-tight">{v.brand}</span>
                            <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-[9px] font-black uppercase border border-gray-200">
                              {v.size_label}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                              Supplier: <span className="text-gray-600">{v.supplier_name || 'N/A'}</span>
                            </span>
                          </div>
                        </div>
                        <div className="text-right mr-8">
                          <div className="flex items-baseline gap-1 justify-end">
                            <span className={cn("text-lg font-black", v.total_quantity! < 5 ? "text-red-600" : "text-gray-900")}>
                              {v.total_quantity}
                            </span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase">{v.unit_of_measurement}s</span>
                          </div>
                          {v.earliest_expiration && (
                            <div className={cn(
                              "text-[9px] font-black uppercase flex items-center justify-end gap-1",
                              new Date(v.earliest_expiration) < new Date() ? "text-red-600" : "text-amber-600"
                            )}>
                              <Calendar className="w-2.5 h-2.5" />
                              Exp: {new Date(v.earliest_expiration).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => addToCart(v, product)}
                          disabled={v.total_quantity === 0}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-md transition-all disabled:opacity-30"
                          title="Add to Cart"
                        >
                          <ShoppingCartIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setShowCheckoutModal(v.id)}
                          disabled={v.total_quantity === 0}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-all disabled:opacity-30"
                          title="Instant Checkout"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setShowAddBatchModal(v.id)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-md transition-all"
                          title="Add Stock"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={async () => {
                            if (window.confirm('Delete this variant and all its stock?')) {
                              await inventoryService.deleteVariant(v.id);
                              loadData();
                              toast.success('Variant deleted');
                            }
                          }}
                          className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-md transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    {/* Expanded Batches View */}
                    {expandedVariants.has(v.id) && (
                      <div className="bg-gray-50/50 border-t border-gray-100 p-4 pl-14">
                        <BatchList variantId={v.id} onUpdate={loadData} />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* History Section */}
          <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs flex items-center gap-2">
                <History className="w-4 h-4 text-gray-400" />
                Transaction History
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Type</th>
                    <th className="px-6 py-3 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Variant</th>
                    <th className="px-6 py-3 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Qty</th>
                    <th className="px-6 py-3 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">User</th>
                    <th className="px-6 py-3 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {history.length > 0 ? (
                    history.map((h) => (
                      <tr key={h.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest",
                            h.type === 'check-in' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-blue-50 text-blue-700 border border-blue-100'
                          )}>
                            {h.type === 'check-in' ? <Plus className="w-2.5 h-2.5" /> : <Minus className="w-2.5 h-2.5" />}
                            {h.type === 'check-in' ? 'In' : 'Out'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-xs font-bold text-gray-900 uppercase tracking-tight">
                            {h.product_variants?.brand}
                          </div>
                          <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">
                            {h.product_variants?.size_label}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-black text-gray-900">
                          {h.quantity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-[10px] text-gray-600 font-black uppercase tracking-widest">
                            <User className="w-3 h-3 text-gray-400" />
                            {h.performed_by.split('@')[0]}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-[10px] text-gray-500 font-bold uppercase">
                            {new Date(h.created_at).toLocaleDateString()}
                          </div>
                          <div className="text-[9px] text-gray-400">
                            {new Date(h.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-gray-400 italic text-sm font-bold">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAddVariantModal && (
        <AddVariantModal 
          productId={product.id} 
          onClose={() => setShowAddVariantModal(false)} 
          onSuccess={loadData} 
        />
      )}
      {showAddBatchModal && (
        <AddBatchModal 
          variantId={showAddBatchModal} 
          onClose={() => setShowAddBatchModal(null)} 
          onSuccess={loadData} 
        />
      )}
      {showCheckoutModal && (
        <CheckoutModal 
          variantId={showCheckoutModal} 
          onClose={() => setShowCheckoutModal(null)} 
          onSuccess={loadData} 
        />
      )}
      {showIconPicker && (
        <IconPickerModal 
          onClose={() => setShowIconPicker(false)} 
          onSelect={handleIconSelect} 
          iconSearch={iconSearch}
          setIconSearch={setIconSearch}
          iconColor={iconColor}
          setIconColor={setIconColor}
          filteredIcons={filteredIcons}
        />
      )}
    </div>
  );
}

// --- Sub-components (Modals & Lists) ---

function BatchList({ variantId, onUpdate }: { variantId: string, onUpdate: () => void }) {
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBatches();
  }, [variantId]);

  const fetchBatches = async () => {
    try {
      const data = await inventoryService.getBatchesByVariant(variantId);
      setBatches(data);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader2 className="w-4 h-4 animate-spin text-gray-300" />;
  if (batches.length === 0) return <p className="text-[10px] text-gray-400 italic font-bold">No active batches.</p>;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 text-[9px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-1">
        <span>Quantity</span>
        <span>Expiration</span>
        <span>Received</span>
        <span className="text-right">Action</span>
      </div>
      {batches.map(b => (
        <div key={b.id} className="grid grid-cols-4 items-center text-[11px] font-bold text-gray-600">
          <span className={cn(b.quantity < 5 ? "text-red-600" : "text-gray-900")}>{b.quantity} units</span>
          <span className={cn(b.expiration_date && new Date(b.expiration_date) < new Date() ? "text-red-600" : "text-gray-600")}>
            {b.expiration_date ? new Date(b.expiration_date).toLocaleDateString() : 'None'}
          </span>
          <span className="text-gray-400">{new Date(b.received_at).toLocaleDateString()}</span>
          <div className="text-right">
            <button 
              onClick={async () => {
                if (window.confirm('Delete this batch? History will be preserved.')) {
                  await inventoryService.deleteBatch(b.id);
                  fetchBatches();
                  onUpdate();
                  toast.success('Batch removed');
                }
              }}
              className="p-1 hover:text-red-600 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AddVariantModal({ productId, onClose, onSuccess }: { productId: string, onClose: () => void, onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    brand: '',
    size_label: '',
    unit_of_measurement: 'piece' as any,
    supplier_name: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await inventoryService.addVariant({ ...formData, product_id: productId });
      toast.success('Variant added');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error('Failed to add variant');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">New Variant</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Brand Name</label>
            <input required value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" placeholder="e.g. Hummus X" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Size / Label</label>
              <input required value={formData.size_label} onChange={e => setFormData({...formData, size_label: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" placeholder="e.g. 500g" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Unit</label>
              <select value={formData.unit_of_measurement} onChange={e => setFormData({...formData, unit_of_measurement: e.target.value as any})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold">
                <option value="piece">Piece</option>
                <option value="pack">Pack</option>
                <option value="box">Box</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Default Supplier</label>
            <input value={formData.supplier_name} onChange={e => setFormData({...formData, supplier_name: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" placeholder="Optional" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-black uppercase text-xs tracking-widest shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Variant'}
          </button>
        </form>
      </div>
    </div>
  );
}

function AddBatchModal({ variantId, onClose, onSuccess }: { variantId: string, onClose: () => void, onSuccess: () => void }) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    quantity: 1,
    expiration_date: '',
    supplier_name: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await inventoryService.addBatch({ 
        ...formData, 
        variant_id: variantId,
        received_at: new Date().toISOString().split('T')[0]
      }, user?.email || 'Unknown');
      toast.success('Stock added');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error('Failed to add stock');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Receive Stock</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Quantity</label>
              <input type="number" required min="1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: parseInt(e.target.value) || 0})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Expiration</label>
              <input type="date" value={formData.expiration_date} onChange={e => setFormData({...formData, expiration_date: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Supplier for this Batch</label>
            <input value={formData.supplier_name} onChange={e => setFormData({...formData, supplier_name: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" placeholder="Optional" />
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Notes</label>
            <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-medium" rows={2} />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white py-3 rounded-lg font-black uppercase text-xs tracking-widest shadow-md hover:bg-emerald-700 transition-all flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Stock'}
          </button>
        </form>
      </div>
    </div>
  );
}

function CheckoutModal({ variantId, onClose, onSuccess }: { variantId: string, onClose: () => void, onSuccess: () => void }) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await inventoryService.checkoutFromVariant(variantId, quantity, user?.email || 'Unknown', notes);
      toast.success('Checkout complete (FEFO)');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Checkout Stock</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 mb-4">
            <p className="text-[10px] text-blue-700 font-black uppercase tracking-widest leading-tight">
              FEFO Logic Active: The system will automatically consume the oldest-expiring stock first.
            </p>
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Quantity to Remove</label>
            <input type="number" required min="1" value={quantity} onChange={e => setQuantity(parseInt(e.target.value) || 0)} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-bold" />
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2 text-sm font-medium" rows={2} placeholder="Reason for checkout..." />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-black uppercase text-xs tracking-widest shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Checkout'}
          </button>
        </form>
      </div>
    </div>
  );
}

function IconPickerModal({ onClose, onSelect, iconSearch, setIconSearch, iconColor, setIconColor, filteredIcons }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-[400px] h-[600px] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="bg-[#2c2c2c] px-4 py-2 flex items-center justify-between text-white">
          <span className="text-xs font-black uppercase tracking-widest">Select Icon</span>
          <button onClick={onClose} className="hover:bg-white/10 p-1 rounded"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 border-b border-gray-100">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search" className="w-full pl-10 pr-4 py-2 text-sm font-bold outline-none" value={iconSearch} onChange={e => setIconSearch(e.target.value)} />
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 pt-3">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full cursor-pointer relative overflow-hidden border border-gray-200" style={{ backgroundColor: iconColor }}>
                <input type="color" value={iconColor} onChange={e => setIconColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
              </div>
              <span className="text-[10px] font-black uppercase text-gray-400">Color</span>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-4 gap-6">
          {filteredIcons.map((iconName: string) => (
            <button key={iconName} onClick={() => onSelect(iconName)} className="flex items-center justify-center transition-transform hover:scale-125">
              <DynamicIcon name={iconName} className="w-7 h-7" style={{ color: iconColor }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
