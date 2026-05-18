import React, { useState, useEffect } from 'react';
import { inventoryService } from '../services/inventory';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Package, 
  Loader2, 
  AlertCircle, 
  X, 
  Save,
  Search,
  ChevronDown
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import type { Category } from '../types';
import toast from 'react-hot-toast';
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
  'Package', 'ShoppingCart', 'Coffee', 'Utensils', 'Beef', 'Carrot', 'Egg', 'Fish',
  'Trash2', 'Wind', 'Droplets', 'Sparkles', 'ShieldCheck', 'Box', 'Archive', 'Truck',
  'ShoppingBag', 'Zap', 'Flame', 'Thermometer', 'Umbrella', 'Sun', 'Moon', 'Cloud'
];

export function AdminCategories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowCategoriesModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    icon_name: 'Package'
  });
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [iconSearch, setIconSearch] = useState('');

  const filteredIcons = ICON_OPTIONS.filter(name => 
    name.toLowerCase().includes(iconSearch.toLowerCase())
  );

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getCategories();
      setCategories(data);
    } catch (err) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (cat?: Category) => {
    if (cat) {
      setEditingCategory(cat);
      setFormData({ name: cat.name, icon_name: cat.icon_name });
    } else {
      setEditingCategory(null);
      setFormData({ name: '', icon_name: 'Package' });
    }
    setShowCategoriesModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      if (editingCategory) {
        await inventoryService.updateCategory(editingCategory.id, formData);
        toast.success('Category updated');
      } else {
        await inventoryService.addCategory(formData);
        toast.success('Category added');
      }
      setShowCategoriesModal(false);
      fetchCategories();
    } catch (err) {
      toast.error('Failed to save category');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure? This will not delete items in this category, but they will no longer be filtered correctly.')) {
      try {
        await inventoryService.deleteCategory(id);
        toast.success('Category deleted');
        fetchCategories();
      } catch (err) {
        toast.error('Failed to delete category');
      }
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-7xl mx-auto py-12 px-4 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Category Management</h1>
          <p className="text-gray-500 font-medium">Add and edit categories for the inventory.</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-black uppercase text-xs tracking-wider shadow-md hover:bg-blue-700 transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center justify-between group hover:shadow-md transition-all">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gray-50 rounded-lg group-hover:bg-blue-50 transition-colors">
                  <DynamicIcon name={cat.icon_name} className="w-6 h-6 text-gray-600 group-hover:text-blue-600" />
                </div>
                <div>
                  <h3 className="font-black text-gray-900 uppercase tracking-tight">{cat.name}</h3>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Category</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenModal(cat)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-all"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(cat.id)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">
                {editingCategory ? 'Edit Category' : 'New Category'}
              </h3>
              <button onClick={() => setShowCategoriesModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div>
                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Category Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value.toLowerCase() })}
                  className="w-full border border-gray-300 rounded-lg p-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. beverages"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Category Icon</label>
                <button
                  type="button"
                  onClick={() => setShowIconPicker(true)}
                  className="w-full flex items-center justify-between border border-gray-300 rounded-lg p-3 hover:bg-gray-50 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <DynamicIcon name={formData.icon_name} className="w-5 h-5 text-blue-600" />
                    <span className="font-bold text-sm text-gray-700">{formData.icon_name}</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCategoriesModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-black uppercase text-xs tracking-wider hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-black uppercase text-xs tracking-wider shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Icon Picker for Category */}
      {showIconPicker && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-4">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-[400px] h-[500px] overflow-hidden flex flex-col">
            <div className="bg-[#2c2c2c] px-4 py-3 flex items-center justify-between text-white">
              <span className="text-xs font-black uppercase tracking-widest">Select Icon</span>
              <button onClick={() => setShowIconPicker(false)} className="hover:bg-white/10 p-1 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search icons..." 
                  className="w-full pl-10 pr-4 py-2 text-sm font-bold text-gray-600 outline-none"
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-4 gap-4">
              {filteredIcons.map((iconName) => (
                <button
                  key={iconName}
                  onClick={() => {
                    setFormData({ ...formData, icon_name: iconName });
                    setShowIconPicker(false);
                  }}
                  className={cn(
                    "p-3 rounded-lg border transition-all flex flex-col items-center gap-2",
                    formData.icon_name === iconName ? "bg-blue-50 border-blue-200" : "border-gray-100 hover:bg-gray-50"
                  )}
                >
                  <DynamicIcon name={iconName} className={cn("w-6 h-6", formData.icon_name === iconName ? "text-blue-600" : "text-gray-500")} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
