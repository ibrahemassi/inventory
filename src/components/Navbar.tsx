import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { inventoryService } from '../services/inventory';
import { 
  LayoutDashboard, 
  List, 
  PlusCircle, 
  History, 
  LogOut, 
  Package, 
  Users, 
  ChevronDown,
  Settings,
  Grid,
  Menu,
  X,
  ChevronRight,
  ShoppingCart,
  Shield
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Category } from '../types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Helper to render dynamic icons
const DynamicIcon = ({ name, className }: { name: string, className?: string }) => {
  const IconComponent = (LucideIcons as any)[name];
  if (!IconComponent) return <Package className={className} />;
  return <IconComponent className={className} />;
};

export function Navbar() {
  const { user, signOut } = useAuth();
  const { totalItems } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [showCategories, setShowCategories] = useState(false);
  const [showAdminMenu, setShowAdminMenu] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchCategories();
    }
  }, [user]);

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const fetchCategories = async () => {
    try {
      const data = await inventoryService.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories for navbar');
    }
  };

  const handleLogout = async () => {
    await signOut();
    toast.success('Logged out');
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Products', path: '/inventory', icon: List },
    { name: 'Add Product', path: '/add-item', icon: PlusCircle },
    { name: 'History', path: '/history', icon: History },
  ];

  if (!user || location.pathname === '/login' || location.pathname === '/register') return null;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 text-blue-600 font-black text-xl tracking-tighter">
              <Package className="w-6 h-6" />
              <span>InvManager</span>
            </Link>
            
            {/* Desktop Navigation */}
            <div className="hidden lg:ml-8 lg:flex lg:space-x-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "inline-flex items-center px-3 py-2 text-[11px] font-black uppercase tracking-wider rounded-md transition-all",
                    location.pathname === item.path
                      ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <item.icon className="w-4 h-4 mr-2" />
                  {item.name}
                </Link>
              ))}

              {/* Categories Dropdown */}
              <div className="relative">
                <button
                  onClick={() => {
                    setShowCategories(!showCategories);
                    setShowAdminMenu(false);
                  }}
                  className={cn(
                    "inline-flex items-center px-3 py-2 text-[11px] font-black uppercase tracking-wider rounded-md transition-all",
                    location.pathname.startsWith('/category')
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-200"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <ChevronDown className={cn("w-4 h-4 mr-2 transition-transform", showCategories && "rotate-180")} />
                  Categories
                </button>

                {showCategories && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowCategories(false)}></div>
                    <div className="absolute left-0 mt-2 w-48 rounded-md shadow-xl bg-white ring-1 ring-black ring-opacity-5 z-20 overflow-hidden border border-gray-100">
                      <div className="py-1">
                        {categories.length > 0 ? (
                          categories.map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/category/${cat.name}`}
                              onClick={() => setShowCategories(false)}
                              className={cn(
                                "flex items-center px-4 py-3 text-[10px] font-black uppercase tracking-wider transition-colors",
                                location.pathname === `/category/${cat.name}`
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "text-gray-600 hover:bg-gray-50"
                              )}
                            >
                              <div className="w-4 h-4 mr-3 flex items-center justify-center">
                                <DynamicIcon name={cat.icon_name} className="w-full h-full text-emerald-500" />
                              </div>
                              {cat.name}
                            </Link>
                          ))
                        ) : (
                          <div className="px-4 py-3 text-[10px] text-gray-400 italic">No categories</div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Admin Dropdown */}
              {user.role === 'admin' && (
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowAdminMenu(!showAdminMenu);
                      setShowCategories(false);
                    }}
                    className={cn(
                      "inline-flex items-center px-3 py-2 text-[11px] font-black uppercase tracking-wider rounded-md transition-all",
                      location.pathname.startsWith('/admin')
                        ? "bg-purple-600 text-white shadow-md shadow-purple-200"
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                    )}
                  >
                    <Settings className={cn("w-4 h-4 mr-2 transition-transform", showAdminMenu && "rotate-180")} />
                    Admin
                  </button>

                  {showAdminMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowAdminMenu(false)}></div>
                      <div className="absolute left-0 mt-2 w-48 rounded-md shadow-xl bg-white ring-1 ring-black ring-opacity-5 z-20 overflow-hidden border border-gray-100">
                        <div className="py-1">
                          <Link
                            to="/admin/users"
                            onClick={() => setShowAdminMenu(false)}
                            className={cn(
                              "flex items-center px-4 py-3 text-[10px] font-black uppercase tracking-wider transition-colors",
                              location.pathname === '/admin/users' ? "bg-purple-50 text-purple-700" : "text-gray-600 hover:bg-gray-50"
                            )}
                          >
                            <Users className="w-4 h-4 mr-3 text-purple-500" />
                            Manage Users
                          </Link>
                          <Link
                            to="/admin/categories"
                            onClick={() => setShowAdminMenu(false)}
                            className={cn(
                              "flex items-center px-4 py-3 text-[10px] font-black uppercase tracking-wider transition-colors",
                              location.pathname === '/admin/categories' ? "bg-purple-50 text-purple-700" : "text-gray-600 hover:bg-gray-50"
                            )}
                          >
                            <Grid className="w-4 h-4 mr-3 text-purple-500" />
                            Manage Categories
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Cart Icon */}
            <Link 
              to="/checkout"
              className={cn(
                "relative p-2 rounded-full transition-all active:scale-90",
                location.pathname === '/checkout' ? "bg-blue-50 text-blue-600" : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
              )}
            >
              <ShoppingCart className="w-6 h-6" />
              {totalItems > 0 && (
                <span className="absolute top-0 right-0 transform translate-x-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                  {totalItems}
                </span>
              )}
            </Link>

            <div className="hidden sm:flex flex-col items-end">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">Logged in as</span>
                <span className={cn(
                  "px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter",
                  user.role === 'admin' ? "bg-purple-100 text-purple-700 border border-purple-200" : "bg-blue-100 text-blue-700 border border-blue-200"
                )}>
                  {user.role === 'admin' && <Shield className="w-2 h-2 inline-block mr-0.5 -mt-0.5" />}
                  {user.role}
                </span>
              </div>
              <span className="text-sm font-black text-gray-900">{user.name}</span>
            </div>
            
            {/* Hamburger Button */}
            <button
              onClick={() => setIsMenuOpen(true)}
              className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-md transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>

            <button
              onClick={handleLogout}
              className="hidden lg:flex p-2 text-gray-400 hover:text-red-600 rounded-full hover:bg-red-50 transition-all active:scale-90 border border-transparent hover:border-red-100"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Menu */}
      {isMenuOpen && (
        <>
          {/* Backdrop with Blur */}
          <div 
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] transition-all duration-300"
            onClick={() => setIsMenuOpen(false)}
          />
          
          {/* Sidebar */}
          <div className={cn(
            "fixed top-0 right-0 h-full w-[280px] bg-white shadow-2xl z-[70] transform transition-transform duration-300 ease-out flex flex-col",
            isMenuOpen ? "translate-x-0" : "translate-x-full"
          )}>
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2 text-blue-600 font-black text-lg tracking-tighter">
                <Package className="w-5 h-5" />
                <span>InvManager</span>
              </div>
              <button 
                onClick={() => setIsMenuOpen(false)}
                className="p-2 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4">
              <div className="px-4 mb-6">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Account</p>
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-black">
                    {user.name?.[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-gray-900 truncate">{user.name}</p>
                    <p className="text-[10px] text-blue-600 font-bold truncate">{user.email}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1 px-2">
                <p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Navigation</p>
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "flex items-center justify-between px-4 py-3 rounded-xl transition-all",
                      location.pathname === item.path
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-100"
                        : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="w-5 h-5" />
                      <span className="text-sm font-black uppercase tracking-tight">{item.name}</span>
                    </div>
                    <ChevronRight className={cn("w-4 h-4 opacity-30", location.pathname === item.path && "opacity-100")} />
                  </Link>
                ))}
                
                {/* Mobile Checkout Link */}
                <Link
                  to="/checkout"
                  className={cn(
                    "flex items-center justify-between px-4 py-3 rounded-xl transition-all",
                    location.pathname === '/checkout'
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-100"
                      : "text-gray-600 hover:bg-gray-50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <ShoppingCart className="w-5 h-5" />
                    <span className="text-sm font-black uppercase tracking-tight">Checkout Cart</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {totalItems > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                        {totalItems}
                      </span>
                    )}
                    <ChevronRight className={cn("w-4 h-4 opacity-30", location.pathname === '/checkout' && "opacity-100")} />
                  </div>
                </Link>
              </div>

              <div className="mt-8 space-y-1 px-2">
                <p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Categories</p>
                <div className="grid grid-cols-1 gap-1">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.name}`}
                      className={cn(
                        "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all",
                        location.pathname === `/category/${cat.name}`
                          ? "bg-emerald-50 text-emerald-700"
                          : "text-gray-600 hover:bg-gray-50"
                      )}
                    >
                      <DynamicIcon name={cat.icon_name} className="w-4 h-4 text-emerald-500" />
                      <span className="uppercase tracking-tight">{cat.name}</span>
                    </Link>
                  ))}
                </div>
              </div>

              {user.role === 'admin' && (
                <div className="mt-8 space-y-1 px-2">
                  <p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Administration</p>
                  <Link
                    to="/admin/users"
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all",
                      location.pathname === '/admin/users' ? "bg-purple-50 text-purple-700" : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <Users className="w-4 h-4 text-purple-500" />
                    <span className="uppercase tracking-tight">Manage Users</span>
                  </Link>
                  <Link
                    to="/admin/categories"
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all",
                      location.pathname === '/admin/categories' ? "bg-purple-50 text-purple-700" : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <Grid className="w-4 h-4 text-purple-500" />
                    <span className="uppercase tracking-tight">Manage Categories</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-3 bg-white border border-red-100 text-red-600 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-red-50 transition-all shadow-sm"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </>
      )}
    </nav>
  );
}
