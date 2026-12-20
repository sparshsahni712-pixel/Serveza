
-- Serveza Phase 3: Operational tables
-- Target: Neon STAGING database only.
-- Every operational record belongs to one restaurant.
-- Orders are always linked to a branch.

BEGIN;

-- 1. MENU CATEGORIES
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id),
  name varchar(100) NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE (id, restaurant_id),
UNIQUE (id, branch_id, restaurant_id),
UNIQUE (branch_id, table_code),
);

CREATE INDEX IF NOT EXISTS idx_menu_categories_restaurant
ON public.menu_categories (restaurant_id);


-- 2. MENU ITEMS
CREATE TABLE IF NOT EXISTS public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id),
  category_id uuid,
  name varchar(150) NOT NULL,
  description text,
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  preparation_time_minutes integer
    CHECK (preparation_time_minutes IS NULL OR preparation_time_minutes >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE (id, restaurant_id),

  CONSTRAINT fk_menu_item_category
    FOREIGN KEY (category_id, restaurant_id)
    REFERENCES public.menu_categories (id, restaurant_id)
    ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant
ON public.menu_items (restaurant_id);

CREATE INDEX IF NOT EXISTS idx_menu_items_category
ON public.menu_items (category_id, restaurant_id);


-- 3. DINING TABLES
CREATE TABLE IF NOT EXISTS public.dining_tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id),
  branch_id uuid NOT NULL,
  table_code varchar(30) NOT NULL,
  capacity integer NOT NULL DEFAULT 4 CHECK (capacity > 0),
  status varchar(20) NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'occupied', 'reserved', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE (id, restaurant_id),
  UNIQUE (branch_id, table_code),

  CONSTRAINT fk_order_dining_table
  FOREIGN KEY (dining_table_id, branch_id, restaurant_id)
  REFERENCES public.dining_tables (id, branch_id, restaurant_id)
  ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_dining_tables_branch
ON public.dining_tables (restaurant_id, branch_id);


-- 4. ORDERS
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id),
  branch_id uuid NOT NULL,
  dining_table_id uuid,
  order_number varchar(40) NOT NULL,
  order_type varchar(20) NOT NULL DEFAULT 'dine_in'
    CHECK (order_type IN ('dine_in', 'takeaway', 'delivery')),
  status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'pending',
      'confirmed',
      'preparing',
      'ready',
      'served',
      'completed',
      'cancelled'
    )),
  customer_name varchar(150),
  customer_phone varchar(30),
  notes text,
  subtotal numeric(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  tax_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  discount_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  created_by_user_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE (id, restaurant_id),
  UNIQUE (restaurant_id, order_number),

  CONSTRAINT fk_order_branch
    FOREIGN KEY (branch_id, restaurant_id)
    REFERENCES public.branches (id, restaurant_id)
    ON DELETE RESTRICT,

  CONSTRAINT fk_order_dining_table
    FOREIGN KEY (dining_table_id, restaurant_id)
    REFERENCES public.dining_tables (id, restaurant_id)
    ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_orders_branch_status
ON public.orders (restaurant_id, branch_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
ON public.orders (restaurant_id, created_at DESC);


-- 5. ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id),
  order_id uuid NOT NULL,
  menu_item_id uuid,
  item_name varchar(150) NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  line_total numeric(12,2) NOT NULL CHECK (line_total >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE (id, restaurant_id),

  CONSTRAINT fk_order_item_order
    FOREIGN KEY (order_id, restaurant_id)
    REFERENCES public.orders (id, restaurant_id)
    ON DELETE CASCADE,

  CONSTRAINT fk_order_item_menu
    FOREIGN KEY (menu_item_id, restaurant_id)
    REFERENCES public.menu_items (id, restaurant_id)
    ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_order_items_order
ON public.order_items (restaurant_id, order_id);


-- 6. ENABLE AND FORCE TENANT RLS
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories FORCE ROW LEVEL SECURITY;

ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items FORCE ROW LEVEL SECURITY;

ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dining_tables FORCE ROW LEVEL SECURITY;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items FORCE ROW LEVEL SECURITY;


-- 7. TENANT ISOLATION POLICIES
DROP POLICY IF EXISTS tenant_isolation ON public.menu_categories;
CREATE POLICY tenant_isolation ON public.menu_categories
FOR ALL TO public
USING (restaurant_id = public.current_tenant_id())
WITH CHECK (restaurant_id = public.current_tenant_id());

DROP POLICY IF EXISTS tenant_isolation ON public.menu_items;
CREATE POLICY tenant_isolation ON public.menu_items
FOR ALL TO public
USING (restaurant_id = public.current_tenant_id())
WITH CHECK (restaurant_id = public.current_tenant_id());

DROP POLICY IF EXISTS tenant_isolation ON public.dining_tables;
CREATE POLICY tenant_isolation ON public.dining_tables
FOR ALL TO public
USING (restaurant_id = public.current_tenant_id())
WITH CHECK (restaurant_id = public.current_tenant_id());

DROP POLICY IF EXISTS tenant_isolation ON public.orders;
CREATE POLICY tenant_isolation ON public.orders
FOR ALL TO public
USING (restaurant_id = public.current_tenant_id())
WITH CHECK (restaurant_id = public.current_tenant_id());

DROP POLICY IF EXISTS tenant_isolation ON public.order_items;
CREATE POLICY tenant_isolation ON public.order_items
FOR ALL TO public
USING (restaurant_id = public.current_tenant_id())
WITH CHECK (restaurant_id = public.current_tenant_id());


-- 8. RUNTIME ROLE PRIVILEGES
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.menu_categories,
  public.menu_items,
  public.dining_tables,
  public.orders,
  public.order_items
TO serveza_app;

COMMIT;
