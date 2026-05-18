import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Product, ProductVariant } from '../types';
import toast from 'react-hot-toast';

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  brand: string;
  size: string;
  quantity: number;
  maxAvailable: number;
  unit: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (variant: ProductVariant, product: Product) => void;
  removeFromCart: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'inv_manager_cart';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    const cached = localStorage.getItem(CART_STORAGE_KEY);
    return cached ? JSON.parse(cached) : [];
  });

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = (variant: ProductVariant, product: Product) => {
    setItems(prev => {
      const existing = prev.find(item => item.variantId === variant.id);
      if (existing) {
        if (existing.quantity >= variant.total_quantity!) {
          toast.error('Cannot add more, stock limit reached');
          return prev;
        }
        toast.success(`Increased ${product.name} quantity`);
        return prev.map(item => 
          item.variantId === variant.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      
      toast.success(`Added ${product.name} to cart`);
      return [...prev, {
        variantId: variant.id,
        productId: product.id,
        productName: product.name,
        brand: variant.brand,
        size: variant.size_label,
        quantity: 1,
        maxAvailable: variant.total_quantity || 0,
        unit: variant.unit_of_measurement
      }];
    });
  };

  const removeFromCart = (variantId: string) => {
    setItems(prev => prev.filter(item => item.variantId !== variantId));
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    setItems(prev => prev.map(item => {
      if (item.variantId === variantId) {
        const newQty = Math.max(1, Math.min(quantity, item.maxAvailable));
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = items.length;

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, totalItems }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
