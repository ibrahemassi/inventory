import { supabase } from './supabase';
import type { Product, ProductVariant, InventoryBatch, InventoryHistory, Category } from '../types';

export const inventoryService = {
  // --- Categories ---
  async getCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) throw error;
    return data as Category[];
  },

  async addCategory(category: { name: string, icon_name: string }) {
    const { data, error } = await supabase
      .from('categories')
      .insert([category])
      .select()
      .single();
    
    if (error) throw error;
    return data as Category;
  },

  async updateCategory(id: string, updates: Partial<Category>) {
    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Category;
  },

  async deleteCategory(id: string) {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // --- Products ---
  async getProducts(categoryFilter?: string) {
    let query = supabase
      .from('products')
      .select(`
        *,
        product_variants (
          id,
          variant_totals (
            total_quantity,
            earliest_expiration
          )
        )
      `)
      .order('name', { ascending: true });

    if (categoryFilter) {
      query = query.eq('category', categoryFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Aggregate totals in JS for the list view
    return data.map(product => {
      const variants = product.product_variants || [];
      const total_quantity = variants.reduce((sum: number, v: any) => 
        sum + (v.variant_totals?.[0]?.total_quantity || 0), 0);
      
      const expirations = variants
        .map((v: any) => v.variant_totals?.[0]?.earliest_expiration)
        .filter(Boolean);
      
      const earliest_expiration = expirations.length > 0 
        ? expirations.sort()[0] 
        : null;

      return {
        ...product,
        total_quantity,
        earliest_expiration,
        variant_count: variants.length
      } as Product;
    });
  },

  async getProductById(id: string) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data as Product;
  },

  async addProduct(product: Omit<Product, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('products')
      .insert([product])
      .select()
      .single();

    if (error) throw error;
    return data as Product;
  },

  async updateProduct(id: string, updates: Partial<Product>) {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Product;
  },

  async deleteProduct(id: string) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // --- Variants ---
  async getVariantsByProduct(productId: string) {
    const { data, error } = await supabase
      .from('product_variants')
      .select(`
        *,
        variant_totals (
          total_quantity,
          earliest_expiration
        )
      `)
      .eq('product_id', productId)
      .order('brand', { ascending: true });

    if (error) throw error;

    return data.map(v => ({
      ...v,
      total_quantity: v.variant_totals?.[0]?.total_quantity || 0,
      earliest_expiration: v.variant_totals?.[0]?.earliest_expiration || null
    })) as ProductVariant[];
  },

  async addVariant(variant: Omit<ProductVariant, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('product_variants')
      .insert([variant])
      .select()
      .single();

    if (error) throw error;
    return data as ProductVariant;
  },

  async updateVariant(id: string, updates: Partial<ProductVariant>) {
    const { data, error } = await supabase
      .from('product_variants')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as ProductVariant;
  },

  async deleteVariant(id: string) {
    const { error } = await supabase
      .from('product_variants')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // --- Batches ---
  async getBatchesByVariant(variantId: string) {
    const { data, error } = await supabase
      .from('inventory_batches')
      .select('*')
      .eq('variant_id', variantId)
      .order('expiration_date', { ascending: true, nullsFirst: false });

    if (error) throw error;
    return data as InventoryBatch[];
  },

  async addBatch(batch: Omit<InventoryBatch, 'id' | 'created_at'>, performedBy: string) {
    // 1. Insert batch
    const { data: newBatch, error: batchError } = await supabase
      .from('inventory_batches')
      .insert([batch])
      .select()
      .single();

    if (batchError) throw batchError;

    // 2. Record history
    const { error: historyError } = await supabase
      .from('inventory_history')
      .insert([{
        variant_id: batch.variant_id,
        batch_id: newBatch.id,
        type: 'check-in',
        quantity: batch.quantity,
        performed_by: performedBy,
        expiration_snapshot: batch.expiration_date,
        supplier_snapshot: batch.supplier_name,
        notes: batch.notes || 'New stock received'
      }]);

    if (historyError) throw historyError;
    return newBatch as InventoryBatch;
  },

  async deleteBatch(id: string) {
    const { error } = await supabase
      .from('inventory_batches')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // --- FEFO Checkout ---
  async checkoutFromVariant(variantId: string, quantity: number, performedBy: string, notes?: string) {
    // 1. Get all batches for this variant, ordered by expiration (FEFO)
    const { data: batches, error: batchError } = await supabase
      .from('inventory_batches')
      .select('*')
      .eq('variant_id', variantId)
      .gt('quantity', 0)
      .order('expiration_date', { ascending: true, nullsFirst: false });

    if (batchError) throw batchError;

    const totalAvailable = batches.reduce((sum, b) => sum + b.quantity, 0);
    if (totalAvailable < quantity) {
      throw new Error(`Insufficient stock. Available: ${totalAvailable}`);
    }

    let remainingToCheckout = quantity;
    const historyEntries = [];
    const batchUpdates = [];

    for (const batch of batches) {
      if (remainingToCheckout <= 0) break;

      const amountFromThisBatch = Math.min(batch.quantity, remainingToCheckout);
      
      batchUpdates.push(
        supabase
          .from('inventory_batches')
          .update({ quantity: batch.quantity - amountFromThisBatch })
          .eq('id', batch.id)
      );

      historyEntries.push({
        variant_id: variantId,
        batch_id: batch.id,
        type: 'check-out',
        quantity: amountFromThisBatch,
        performed_by: performedBy,
        expiration_snapshot: batch.expiration_date,
        supplier_snapshot: batch.supplier_name,
        notes: notes || 'Standard checkout'
      });

      remainingToCheckout -= amountFromThisBatch;
    }

    // Execute all updates and history inserts
    const results = await Promise.all([
      ...batchUpdates,
      supabase.from('inventory_history').insert(historyEntries)
    ]);

    const errors = results.filter(r => r.error).map(r => r.error);
    if (errors.length > 0) throw errors[0];

    return true;
  },

  async bulkCheckout(items: { variantId: string, quantity: number }[], performedBy: string, notes?: string) {
    // We'll run each checkout sequentially to handle errors properly
    // In a real production app, this would ideally be a single RPC call for atomicity
    for (const item of items) {
      await this.checkoutFromVariant(item.variantId, item.quantity, performedBy, notes);
    }
    return true;
  },

  // --- History ---
  async getRecentHistory(limit = 10) {
    const { data, error } = await supabase
      .from('inventory_history')
      .select(`
        *,
        product_variants (
          brand,
          size_label,
          products (name)
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data as any[];
  },

  async getHistoryByProduct(productId: string) {
    const { data, error } = await supabase
      .from('inventory_history')
      .select(`
        *,
        product_variants!inner (
          brand,
          size_label
        )
      `)
      .eq('product_variants.product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as any[];
  },

  async getHistory(startDate?: string, endDate?: string, type?: 'check-in' | 'check-out') {
    let query = supabase
      .from('inventory_history')
      .select(`
        *,
        product_variants (
          brand,
          size_label,
          products (name)
        )
      `)
      .order('created_at', { ascending: false });

    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    if (endDate) {
      const end = endDate.includes('T') ? endDate : `${endDate}T23:59:59`;
      query = query.lte('created_at', end);
    }
    if (type) {
      query = query.eq('type', type);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as any[];
  },

  // --- Media ---
  async uploadItemImage(file: File, productId: string) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${productId}-${Math.random()}.${fileExt}`;
    const filePath = `product-images/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('inventory-assets')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('inventory-assets')
      .getPublicUrl(filePath);

    return { filePath, publicUrl };
  },

  // --- Subscriptions ---
  subscribeToChanges(callback: () => void) {
    return supabase
      .channel('inventory_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_batches' }, callback)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, callback)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_variants' }, callback)
      .subscribe();
  }
};
