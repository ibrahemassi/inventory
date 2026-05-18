export interface Category {
  id: string;
  name: string;
  icon_name: string;
  created_at: string;
}

export type UnitOfMeasurement = 'pack' | 'piece' | 'box';

export interface Product {
  id: string;
  name: string;
  category: string;
  description?: string;
  image_path?: string;
  image_url?: string;
  icon_name?: string;
  tags?: string[];
  created_at: string;
  // Aggregated fields from view/join
  total_quantity?: number;
  earliest_expiration?: string | null;
  variant_count?: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  brand: string;
  size_label: string;
  unit_of_measurement: UnitOfMeasurement;
  supplier_name?: string;
  created_at: string;
  // Aggregated fields
  total_quantity?: number;
  earliest_expiration?: string | null;
}

export interface InventoryBatch {
  id: string;
  variant_id: string;
  quantity: number;
  expiration_date?: string | null;
  received_at: string;
  supplier_name?: string;
  notes?: string;
  created_at: string;
}

export interface InventoryHistory {
  id: string;
  variant_id: string;
  batch_id?: string | null;
  type: 'check-in' | 'check-out';
  quantity: number;
  performed_by: string;
  notes?: string;
  expiration_snapshot?: string | null;
  supplier_snapshot?: string | null;
  created_at: string;
  // Joined fields for display
  products?: {
    name: string;
  };
  product_variants?: {
    brand: string;
    size_label: string;
  };
}

export interface User {
  id: string;
  email?: string;
  name?: string;
  role?: 'admin' | 'user';
}
