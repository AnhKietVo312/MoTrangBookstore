# ==============================================================================
# Mở Trang Bookstore — Supabase PostgreSQL Schema, RBAC & Seed Data
# Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query
# ==============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. ENUMS
-- ------------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('admin', 'staff', 'customer', 'shipper');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_status as enum ('active', 'locked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type membership_tier as enum ('dong', 'bac', 'vang', 'kim_cuong');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum (
    'pending',
    'confirmed',
    'cod_verified',
    'packing',
    'assigned',
    'shipping',
    'delivered',
    'delivery_failed',
    'returning',
    'returned',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('cod', 'bank_transfer', 'vnpay', 'momo', 'card');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'paid', 'refund_pending', 'refunded', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type return_status as enum ('requested', 'approved', 'rejected', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ticket_status as enum ('open', 'in_progress', 'resolved', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type cod_remittance_status as enum ('pending', 'confirmed', 'disputed');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- 2. PROFILES, AUTH AUDIT & LOGIN HISTORY
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  avatar_url text,
  role user_role not null default 'customer',
  status account_status not null default 'active',
  membership membership_tier not null default 'dong',
  loyalty_points integer not null default 0 check (loyalty_points >= 0),
  total_spent numeric(14, 0) not null default 0 check (total_spent >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.login_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  email text not null,
  role user_role,
  ip_address text,
  user_agent text,
  success boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role user_role not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Nhà riêng',
  recipient_name text not null,
  phone text not null,
  street text not null,
  ward text,
  district text not null,
  city text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 3. CATALOG: CATEGORIES, AUTHORS, PUBLISHERS, BOOKS & INVENTORY
-- ------------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.publishers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  website text,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  isbn text not null unique,
  slug text not null unique,
  title text not null,
  subtitle text,
  author_id uuid references public.authors(id) on delete set null,
  publisher_id uuid references public.publishers(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(12, 0) not null check (price >= 0),
  original_price numeric(12, 0) check (original_price is null or original_price >= 0),
  cost_price numeric(12, 0) not null default 0 check (cost_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  sold_count integer not null default 0 check (sold_count >= 0),
  rating numeric(3, 2) not null default 5.00 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  cover_url text not null,
  pages integer not null default 200,
  publish_year integer not null default 2025,
  format text not null default 'Bìa mềm',
  description text not null,
  sample_excerpt text,
  table_of_contents jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_flash_sale boolean not null default false,
  is_slow_moving boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.book_stock_movements (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  movement_type text not null check (movement_type in ('import', 'export', 'adjustment', 'order_deduct', 'return_restock')),
  quantity_delta integer not null,
  previous_stock integer not null,
  new_stock integer not null,
  note text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 4. PROMOTIONS, BANNERS & SYSTEM SETTINGS
-- ------------------------------------------------------------------------------
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(12, 0) not null check (discount_value > 0),
  min_order_value numeric(12, 0) not null default 0 check (min_order_value >= 0),
  max_discount numeric(12, 0),
  budget_cap numeric(14, 0) not null default 0,
  budget_used numeric(14, 0) not null default 0,
  usage_limit integer not null default 1000,
  usage_count integer not null default 0,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null default (now() + interval '30 days'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text not null,
  cta_label text,
  cta_href text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 5. ORDERS, ITEMS, DELIVERY PROOFS, COD REMITTANCES & RETURNS
-- ------------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  shipping_address text not null,
  route_zone text default 'Nội thành Q1',
  priority text not null default 'normal' check (priority in ('normal', 'express')),
  status order_status not null default 'pending',
  payment_method payment_method not null default 'cod',
  payment_status payment_status not null default 'pending',
  subtotal numeric(14, 0) not null check (subtotal >= 0),
  discount_amount numeric(14, 0) not null default 0 check (discount_amount >= 0),
  tax_amount numeric(14, 0) not null default 0 check (tax_amount >= 0),
  shipping_fee numeric(14, 0) not null default 0 check (shipping_fee >= 0),
  total_amount numeric(14, 0) not null check (total_amount >= 0),
  voucher_code text,
  cod_amount numeric(14, 0) not null default 0 check (cod_amount >= 0),
  cod_collected boolean not null default false,
  shipper_id uuid references public.profiles(id) on delete set null,
  carrier_name text default 'Đội giao Mở Trang',
  tracking_code text,
  fail_reason text,
  next_attempt_at timestamptz,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  book_title text not null,
  isbn text,
  cover_url text,
  unit_price numeric(12, 0) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(14, 0) not null check (line_total >= 0)
);

create table if not exists public.delivery_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shipper_id uuid references public.profiles(id) on delete set null,
  proof_type text not null check (proof_type in ('photo', 'signature', 'otp')),
  photo_url text,
  signature_data text,
  otp_verified boolean not null default false,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.cod_remittances (
  id uuid primary key default gen_random_uuid(),
  shipper_id uuid not null references public.profiles(id) on delete restrict,
  shipper_name text not null,
  amount numeric(14, 0) not null check (amount > 0),
  order_codes text[] not null default '{}',
  status cod_remittance_status not null default 'pending',
  note text,
  confirmed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

create table if not exists public.return_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_code text not null,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  reason text not null,
  refund_amount numeric(14, 0) not null check (refund_amount >= 0),
  requires_admin_approval boolean not null default false,
  status return_status not null default 'requested',
  decision_note text,
  decided_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 6. ENGAGEMENT: REVIEWS, WISHLISTS, RESTOCK ALERTS, TICKETS & SHIFT REPORTS
-- ------------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  user_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_flagged boolean not null default false,
  flag_reason text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, book_id)
);

create table if not exists public.restock_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  email text not null,
  book_id uuid not null references public.books(id) on delete cascade,
  notified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  order_code text,
  subject text not null,
  status ticket_status not null default 'open',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  assigned_staff_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_role user_role not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.shift_reports (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references public.profiles(id) on delete set null,
  staff_name text not null,
  shift_name text not null,
  orders_confirmed integer not null default 0,
  orders_packed integer not null default 0,
  tickets_resolved integer not null default 0,
  cod_verified_total numeric(14, 0) not null default 0,
  summary_note text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 7. INDEXES FOR PERFORMANCE
-- ------------------------------------------------------------------------------
create index if not exists idx_books_category on public.books(category_id);
create index if not exists idx_books_isbn on public.books(isbn);
create index if not exists idx_books_title on public.books using gin (to_tsvector('simple', title));
create index if not exists idx_orders_customer on public.orders(customer_id);
create index if not exists idx_orders_shipper on public.orders(shipper_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- ------------------------------------------------------------------------------
-- 8. TRIGGERS (updated_at & auto-create profile on signup)
-- ------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at before update on public.books
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RBAC)
-- ------------------------------------------------------------------------------
create or replace function public.current_user_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.authors enable row level security;
alter table public.publishers enable row level security;
alter table public.books enable row level security;
alter table public.promotions enable row level security;
alter table public.banners enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.delivery_proofs enable row level security;
alter table public.cod_remittances enable row level security;
alter table public.return_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;
alter table public.restock_alerts enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.audit_logs enable row level security;
alter table public.login_history enable row level security;
alter table public.system_settings enable row level security;
alter table public.shift_reports enable row level security;
alter table public.book_stock_movements enable row level security;

-- Public readable catalog
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read authors" on public.authors for select using (true);
create policy "Public read publishers" on public.publishers for select using (true);
create policy "Public read active books" on public.books for select using (active = true or public.current_user_role() in ('admin', 'staff'));
create policy "Public read active banners" on public.banners for select using (active = true or public.current_user_role() = 'admin');
create policy "Public read active promotions" on public.promotions for select using (active = true or public.current_user_role() = 'admin');
create policy "Public read approved reviews" on public.reviews for select using (status = 'approved' or public.current_user_role() in ('admin', 'staff'));

-- Admin/Staff catalog management
create policy "Admin manage categories" on public.categories for all using (public.current_user_role() = 'admin');
create policy "Admin manage authors" on public.authors for all using (public.current_user_role() = 'admin');
create policy "Admin manage publishers" on public.publishers for all using (public.current_user_role() = 'admin');
create policy "Admin Staff manage books" on public.books for all using (public.current_user_role() in ('admin', 'staff'));
create policy "Admin manage promotions" on public.promotions for all using (public.current_user_role() = 'admin');
create policy "Admin manage banners" on public.banners for all using (public.current_user_role() = 'admin');
create policy "Admin manage settings" on public.system_settings for all using (public.current_user_role() = 'admin');
create policy "Admin read audit logs" on public.audit_logs for select using (public.current_user_role() = 'admin');
create policy "Admin read login history" on public.login_history for select using (public.current_user_role() = 'admin');

-- Profiles & Addresses
create policy "Users view own profile or Admin/Staff" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() in ('admin', 'staff'));
create policy "Users update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "Admin manage all profiles" on public.profiles
  for all using (public.current_user_role() = 'admin');

create policy "Users manage own addresses" on public.addresses
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Orders
create policy "Orders read by role" on public.orders for select using (
  customer_id = auth.uid()
  or shipper_id = auth.uid()
  or public.current_user_role() in ('admin', 'staff')
);
create policy "Customers create orders" on public.orders for insert with check (
  customer_id = auth.uid() or auth.uid() is not null
);
create policy "Staff/Admin/Shipper update orders" on public.orders for update using (
  public.current_user_role() in ('admin', 'staff')
  or (public.current_user_role() = 'shipper' and shipper_id = auth.uid())
);

-- Order items
create policy "Order items follow parent order" on public.order_items for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.customer_id = auth.uid() or o.shipper_id = auth.uid() or public.current_user_role() in ('admin', 'staff'))
  )
);

-- Delivery proofs
create policy "Delivery proofs access" on public.delivery_proofs for all using (
  shipper_id = auth.uid() or public.current_user_role() in ('admin', 'staff')
);

-- COD remittances
create policy "COD remittances read" on public.cod_remittances for select using (
  shipper_id = auth.uid() or public.current_user_role() in ('admin', 'staff')
);
create policy "Shipper submit COD" on public.cod_remittances for insert with check (
  shipper_id = auth.uid() and public.current_user_role() = 'shipper'
);
create policy "Admin confirm COD" on public.cod_remittances for update using (
  public.current_user_role() = 'admin'
);

-- Returns
create policy "Returns access" on public.return_requests for select using (
  customer_id = auth.uid() or public.current_user_role() in ('admin', 'staff')
);
create policy "Customer create return" on public.return_requests for insert with check (
  customer_id = auth.uid()
);
create policy "Admin/Staff update return" on public.return_requests for update using (
  public.current_user_role() in ('admin', 'staff')
);

-- Wishlists & Restock alerts
create policy "Users manage wishlist" on public.wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users create restock alerts" on public.restock_alerts for insert with check (true);
create policy "Admin/Staff view restock alerts" on public.restock_alerts for select using (public.current_user_role() in ('admin', 'staff'));

-- Tickets & Shift reports
create policy "Tickets access" on public.support_tickets for all using (
  customer_id = auth.uid() or public.current_user_role() in ('admin', 'staff')
);
create policy "Ticket messages access" on public.ticket_messages for all using (
  exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and (t.customer_id = auth.uid() or public.current_user_role() in ('admin', 'staff'))
  )
);
create policy "Shift reports Staff/Admin" on public.shift_reports for all using (
  public.current_user_role() in ('admin', 'staff')
);
create policy "Stock movements Staff/Admin" on public.book_stock_movements for all using (
  public.current_user_role() in ('admin', 'staff')
);

-- ------------------------------------------------------------------------------
-- 10. INITIAL SEED DATA (SAFE TO RE-RUN)
-- ------------------------------------------------------------------------------
insert into public.categories (slug, name, description, sort_order) values
  ('van-hoc', 'Văn học', 'Tiểu thuyết, tản văn và tác phẩm kinh điển trong nước & thế giới', 1),
  ('kinh-te', 'Kinh tế & Chiến lược', 'Quản trị, tài chính, khởi nghiệp và tư duy kinh doanh hiện đại', 2),
  ('thiet-ke', 'Thiết kế & Công nghệ', 'Kiến trúc, UI/UX, công nghệ sáng tạo và thẩm mỹ tối giản', 3),
  ('tam-ly', 'Tâm lý & Sống chậm', 'Chánh niệm, phát triển bản thân và cân bằng nội tâm', 4),
  ('lich-su', 'Lịch sử & Triết học', 'Khảo cứu, tư tưởng nhân loại và dòng chảy văn hóa', 5)
on conflict (slug) do nothing;

insert into public.system_settings (key, value) values
  ('tax_policy', '{"vat_percent": 5, "apply_on_shipping": false}'::jsonb),
  ('shipping_policy', '{"standard_fee": 25000, "express_fee": 45000, "free_shipping_threshold": 350000}'::jsonb),
  ('return_policy', '{"window_days": 14, "admin_approval_threshold": 500000}'::jsonb),
  ('payment_gateways', '{"cod_enabled": true, "bank_transfer_enabled": true, "vnpay_enabled": true, "momo_enabled": true}'::jsonb),
  ('seo_config', '{"site_title": "Mở Trang — Hiệu sách trực tuyến tuyển chọn", "meta_description": "Khám phá sách hay về văn học, kinh tế, kiến trúc và sống chậm. Giao nhanh nội thành, đọc thử miễn phí."}'::jsonb)
on conflict (key) do nothing;
