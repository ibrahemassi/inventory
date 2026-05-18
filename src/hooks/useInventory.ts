import { useState, useEffect } from 'react';
import { inventoryService } from '../services/inventory';
import toast from 'react-hot-toast';
import type { Product } from '../types';

const PRODUCTS_CACHE_PREFIX = 'inv_manager_products_cache_';

export function useInventory(category?: string) {
  const cacheKey = `${PRODUCTS_CACHE_PREFIX}${category || 'all'}`;
  
  const [products, setProducts] = useState<Product[]>(() => {
    const cached = localStorage.getItem(cacheKey);
    return cached ? JSON.parse(cached) : [];
  });
  
  const [loading, setLoading] = useState(!localStorage.getItem(cacheKey));
  const [error, setError] = useState<Error | null>(null);

  const fetchProducts = async (silent = false) => {
    try {
      if (!silent && products.length === 0) setLoading(true);
      
      const data = await inventoryService.getProducts(category);
      setProducts(data);
      localStorage.setItem(cacheKey, JSON.stringify(data));
      setError(null);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error('Failed to fetch products');
      setError(errorObj);
      if (!silent) {
        toast.error('Failed to load inventory');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();

    // Set up realtime subscription
    const subscription = inventoryService.subscribeToChanges(() => {
      fetchProducts(true); // Fetch silently on updates
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [category]);

  return { products, loading, error, refresh: fetchProducts };
}
