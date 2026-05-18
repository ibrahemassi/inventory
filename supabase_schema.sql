-- ==========================================
-- MIGRATION INSTRUCTIONS
-- ==========================================
-- 1. Open your Supabase Dashboard -> SQL Editor
-- 2. Paste the entire content of this file
-- 3. Run the script
-- 
-- WARNING: This script will DROP existing tables (items, inventory_history, categories)
-- and recreate them with the new 3-level hierarchy structure.
-- ==========================================

-- Drop existing objects if they exist
DROP VIEW IF EXISTS variant_totals;
DROP TRIGGER IF EXISTS on_inventory_history_insert ON inventory_history;
DROP FUNCTION IF EXISTS handle_inventory_history();
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP TABLE IF EXISTS inventory_history;
DROP TABLE IF EXISTS inventory_batches;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS items; -- Old table name
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS profiles;

-- 1. Categories Table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  icon_name TEXT DEFAULT 'Package',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Products Table (Shared info)
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL REFERENCES categories(name) ON UPDATE CASCADE,
  description TEXT,
  image_path TEXT,
  image_url TEXT,
  icon_name TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Product Variants (Brand + Size)
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  brand TEXT NOT NULL,
  size_label TEXT NOT NULL, -- e.g. "500g", "1L"
  unit_of_measurement TEXT NOT NULL CHECK (unit_of_measurement IN ('pack', 'piece', 'box')),
  supplier_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (product_id, brand, size_label)
);

-- 4. Inventory Batches (Physical stock with expiration)
CREATE TABLE inventory_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  expiration_date DATE,
  received_at DATE DEFAULT CURRENT_DATE,
  supplier_name TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Inventory History (Reworked for variants/batches)
CREATE TABLE inventory_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES inventory_batches(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('check-in', 'check-out')),
  quantity INTEGER NOT NULL,
  performed_by TEXT NOT NULL,
  notes TEXT,
  expiration_snapshot DATE,
  supplier_snapshot TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Profiles Table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Views for Aggregation
CREATE VIEW variant_totals AS
  SELECT 
    variant_id, 
    COALESCE(SUM(quantity), 0) AS total_quantity,
    MIN(expiration_date) AS earliest_expiration
  FROM inventory_batches 
  GROUP BY variant_id;

-- 8. Indexes
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_batches_variant_expiration ON inventory_batches(variant_id, expiration_date NULLS LAST);
CREATE INDEX idx_history_variant_created ON inventory_history(variant_id, created_at DESC);

-- 9. Realtime Configuration
ALTER PUBLICATION supabase_realtime ADD TABLE categories;
ALTER PUBLICATION supabase_realtime ADD TABLE products;
ALTER PUBLICATION supabase_realtime ADD TABLE product_variants;
ALTER PUBLICATION supabase_realtime ADD TABLE inventory_batches;
ALTER PUBLICATION supabase_realtime ADD TABLE inventory_history;

-- 10. Row Level Security (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Simple Policies (Allow all for now as per previous setup)
CREATE POLICY "Allow all access to categories" ON categories FOR ALL USING (true);
CREATE POLICY "Allow all access to products" ON products FOR ALL USING (true);
CREATE POLICY "Allow all access to product_variants" ON product_variants FOR ALL USING (true);
CREATE POLICY "Allow all access to inventory_batches" ON inventory_batches FOR ALL USING (true);
CREATE POLICY "Allow all access to inventory_history" ON inventory_history FOR ALL USING (true);
CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- 11. Triggers & Functions
-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, full_name)
  VALUES (
    NEW.id, 
    NEW.email, 
    'user',
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 12. Seed Data
INSERT INTO categories (name, icon_name) VALUES 
('food', 'Apple'),
('cleaning', 'Wind'),
('essentials', 'ShieldCheck');
