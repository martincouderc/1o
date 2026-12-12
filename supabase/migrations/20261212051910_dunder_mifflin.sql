-- Dunder Mifflin: branches, staff, clients, paper products, and orders.
-- Signed-in staff can read the whole company directory. Writes stay on service_role.

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null,
  state text not null
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null unique,
  job_title text not null,
  branch_id uuid not null references public.branches (id),
  department_id uuid not null references public.departments (id),
  manager_id uuid references public.employees (id),
  hired_on date not null
);

create index employees_branch_id_idx on public.employees (branch_id);
create index employees_department_id_idx on public.employees (department_id);
create index employees_manager_id_idx on public.employees (manager_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sku text not null unique,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  unit text not null
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  branch_id uuid not null references public.branches (id),
  account_owner_id uuid not null references public.employees (id)
);

create index clients_branch_id_idx on public.clients (branch_id);
create index clients_account_owner_id_idx on public.clients (account_owner_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id),
  sold_by uuid not null references public.employees (id),
  ordered_on date not null,
  status text not null check (status in ('open', 'fulfilled', 'cancelled'))
);

create index orders_client_id_idx on public.orders (client_id);
create index orders_sold_by_idx on public.orders (sold_by);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  unique (order_id, product_id)
);

create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

grant select on public.branches, public.departments, public.employees, public.products, public.clients, public.orders, public.order_items to authenticated;
grant select, insert, update, delete on public.branches, public.departments, public.employees, public.products, public.clients, public.orders, public.order_items to service_role;

alter table public.branches enable row level security;
alter table public.departments enable row level security;
alter table public.employees enable row level security;
alter table public.products enable row level security;
alter table public.clients enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "staff can read branches"
  on public.branches for select to authenticated using (true);
create policy "staff can read departments"
  on public.departments for select to authenticated using (true);
create policy "staff can read employees"
  on public.employees for select to authenticated using (true);
create policy "staff can read products"
  on public.products for select to authenticated using (true);
create policy "staff can read clients"
  on public.clients for select to authenticated using (true);
create policy "staff can read orders"
  on public.orders for select to authenticated using (true);
create policy "staff can read order items"
  on public.order_items for select to authenticated using (true);

insert into public.branches (id, name, city, state) values
  ('11111111-1111-4111-8111-111111111111', 'Scranton', 'Scranton', 'PA'),
  ('22222222-2222-4222-8222-222222222222', 'Stamford', 'Stamford', 'CT'),
  ('33333333-3333-4333-8333-333333333333', 'Utica', 'Utica', 'NY'),
  ('44444444-4444-4444-8444-444444444444', 'Corporate', 'New York', 'NY');

insert into public.departments (id, name) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Management'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'Sales'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'Accounting'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'Reception'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5', 'Human Resources'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6', 'Warehouse'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa7', 'Customer Service'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8', 'Quality Assurance'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9', 'Supplier Relations'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab', 'Corporate');

insert into public.employees (
  id, first_name, last_name, email, job_title, branch_id, department_id, manager_id, hired_on
) values
  ('e0000000-0000-4000-8000-000000000001', 'David', 'Wallace', 'david.wallace@dundermifflin.com', 'Chief Financial Officer', '44444444-4444-4444-8444-444444444444', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab', null, '2001-01-15'),
  ('e0000000-0000-4000-8000-000000000002', 'Michael', 'Scott', 'michael.scott@dundermifflin.com', 'Regional Manager', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'e0000000-0000-4000-8000-000000000001', '1996-04-01'),
  ('e0000000-0000-4000-8000-000000000003', 'Dwight', 'Schrute', 'dwight.schrute@dundermifflin.com', 'Assistant to the Regional Manager', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'e0000000-0000-4000-8000-000000000002', '1998-06-01'),
  ('e0000000-0000-4000-8000-000000000004', 'Jim', 'Halpert', 'jim.halpert@dundermifflin.com', 'Sales Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'e0000000-0000-4000-8000-000000000002', '2001-02-12'),
  ('e0000000-0000-4000-8000-000000000005', 'Pam', 'Beesly', 'pam.beesly@dundermifflin.com', 'Receptionist', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'e0000000-0000-4000-8000-000000000002', '2002-06-15'),
  ('e0000000-0000-4000-8000-000000000006', 'Ryan', 'Howard', 'ryan.howard@dundermifflin.com', 'Temp', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'e0000000-0000-4000-8000-000000000002', '2005-03-24'),
  ('e0000000-0000-4000-8000-000000000007', 'Stanley', 'Hudson', 'stanley.hudson@dundermifflin.com', 'Sales Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'e0000000-0000-4000-8000-000000000002', '1994-09-01'),
  ('e0000000-0000-4000-8000-000000000008', 'Phyllis', 'Vance', 'phyllis.vance@dundermifflin.com', 'Sales Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'e0000000-0000-4000-8000-000000000002', '1995-11-12'),
  ('e0000000-0000-4000-8000-000000000009', 'Andy', 'Bernard', 'andy.bernard@dundermifflin.com', 'Sales Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'e0000000-0000-4000-8000-000000000002', '2006-01-15'),
  ('e0000000-0000-4000-8000-00000000000a', 'Angela', 'Martin', 'angela.martin@dundermifflin.com', 'Senior Accountant', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'e0000000-0000-4000-8000-000000000002', '1999-04-08'),
  ('e0000000-0000-4000-8000-00000000000b', 'Kevin', 'Malone', 'kevin.malone@dundermifflin.com', 'Accountant', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'e0000000-0000-4000-8000-000000000002', '2000-08-20'),
  ('e0000000-0000-4000-8000-00000000000c', 'Oscar', 'Martinez', 'oscar.martinez@dundermifflin.com', 'Accountant', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'e0000000-0000-4000-8000-000000000002', '2001-01-14'),
  ('e0000000-0000-4000-8000-00000000000d', 'Meredith', 'Palmer', 'meredith.palmer@dundermifflin.com', 'Supplier Relations Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9', 'e0000000-0000-4000-8000-000000000002', '1997-05-03'),
  ('e0000000-0000-4000-8000-00000000000e', 'Creed', 'Bratton', 'creed.bratton@dundermifflin.com', 'Quality Assurance Director', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8', 'e0000000-0000-4000-8000-000000000002', '1992-10-31'),
  ('e0000000-0000-4000-8000-00000000000f', 'Toby', 'Flenderson', 'toby.flenderson@dundermifflin.com', 'Human Resources Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5', 'e0000000-0000-4000-8000-000000000001', '2004-02-02'),
  ('e0000000-0000-4000-8000-000000000010', 'Kelly', 'Kapoor', 'kelly.kapoor@dundermifflin.com', 'Customer Service Representative', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa7', 'e0000000-0000-4000-8000-000000000002', '2003-07-19'),
  ('e0000000-0000-4000-8000-000000000011', 'Darryl', 'Philbin', 'darryl.philbin@dundermifflin.com', 'Warehouse Foreman', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6', 'e0000000-0000-4000-8000-000000000002', '1998-11-01');

insert into public.products (id, name, sku, unit_price_cents, unit) values
  ('f0000000-0000-4000-8000-000000000001', 'Standard Copy Paper 20lb', 'DM-REAM-20', 649, 'ream'),
  ('f0000000-0000-4000-8000-000000000002', 'Premium Copy Paper 24lb', 'DM-REAM-24', 899, 'ream'),
  ('f0000000-0000-4000-8000-000000000003', 'Colored Copy Paper', 'DM-REAM-COLOR', 1199, 'ream'),
  ('f0000000-0000-4000-8000-000000000004', 'Cardstock 110lb', 'DM-CARD-110', 1499, 'ream'),
  ('f0000000-0000-4000-8000-000000000005', 'Legal Pad', 'DM-PAD-LEGAL', 399, 'pack');

insert into public.clients (id, name, branch_id, account_owner_id) values
  ('c0000000-0000-4000-8000-000000000001', 'Lackawanna County', '11111111-1111-4111-8111-111111111111', 'e0000000-0000-4000-8000-000000000004'),
  ('c0000000-0000-4000-8000-000000000002', 'Dunmore High School', '11111111-1111-4111-8111-111111111111', 'e0000000-0000-4000-8000-000000000003'),
  ('c0000000-0000-4000-8000-000000000003', 'Blue Cross', '11111111-1111-4111-8111-111111111111', 'e0000000-0000-4000-8000-000000000008'),
  ('c0000000-0000-4000-8000-000000000004', 'Vance Refrigeration', '11111111-1111-4111-8111-111111111111', 'e0000000-0000-4000-8000-000000000008'),
  ('c0000000-0000-4000-8000-000000000005', 'Scranton Business Park', '11111111-1111-4111-8111-111111111111', 'e0000000-0000-4000-8000-000000000007');

insert into public.orders (id, client_id, sold_by, ordered_on, status) values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000004', '2009-03-02', 'fulfilled'),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000003', '2009-03-18', 'fulfilled'),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000008', '2009-04-01', 'open'),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000008', '2009-04-04', 'open'),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', '2009-02-11', 'cancelled');

insert into public.order_items (order_id, product_id, quantity, unit_price_cents) values
  ('d0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 40, 649),
  ('d0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002', 20, 899),
  ('d0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 100, 649),
  ('d0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000004', 10, 1499),
  ('d0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000002', 25, 899),
  ('d0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000003', 10, 1199),
  ('d0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000001', 12, 649),
  ('d0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000005', 6, 399),
  ('d0000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000003', 8, 1199);
