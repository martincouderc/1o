-- Order status board on top of existing lifecycle statuses.
-- Live already uses: new, taken, confirmed, pending_warehouse, packaging,
-- pending_shipment, sent, invoiced, paid, cancelled (+ packaging_by, seller checks).

create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  platform text not null default 'grok' check (platform in ('grok', 'cursor', 'other')),
  account_label text,
  status text not null default 'idle'
    check (status in ('working', 'idle', 'blocked', 'offline')),
  last_heartbeat_at timestamptz,
  auth_user_id uuid unique,
  created_at timestamptz not null default now()
);

alter table public.orders
  add column if not exists is_demo boolean not null default false;

alter table public.orders
  add column if not exists current_agent_id uuid references public.agents (id) on delete set null;

create index if not exists orders_is_demo_status_idx on public.orders (is_demo, status);
create index if not exists orders_current_agent_id_idx on public.orders (current_agent_id);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete cascade,
  agent_id uuid references public.agents (id) on delete set null,
  event_type text not null default 'note'
    check (event_type in ('started', 'progress', 'status_change', 'completed', 'blocked', 'note', 'heartbeat')),
  from_status text,
  to_status text,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_order_id_idx on public.activity_events (order_id, created_at desc);
create index if not exists activity_events_created_at_idx on public.activity_events (created_at desc);

create table if not exists public.context_docs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  role text not null check (role in ('ceo', 'dept_lead', 'staff', 'bot')),
  created_at timestamptz not null default now()
);

insert into public.agents (id, name, platform, account_label, status, last_heartbeat_at) values
  ('a0000000-0000-4000-8000-000000000001', 'Schrute Bot', 'grok', 'grok-account-1', 'working', now()),
  ('a0000000-0000-4000-8000-000000000002', 'Halpert Bot', 'grok', 'grok-account-2', 'working', now())
on conflict (id) do update set
  name = excluded.name,
  status = excluded.status,
  last_heartbeat_at = excluded.last_heartbeat_at;

update public.orders set is_demo = false where is_demo is distinct from false;

-- Showcase orders (align with live status names + packaging_by rule)
insert into public.orders (id, client_id, sold_by, ordered_on, status, packaging_by, is_demo, current_agent_id) values
  (
    'd1111111-1111-4111-8111-111111111101',
    'c0000000-0000-4000-8000-000000000001',
    'e0000000-0000-4000-8000-000000000004',
    current_date,
    'packaging',
    'e0000000-0000-4000-8000-000000000011',
    true,
    'a0000000-0000-4000-8000-000000000001'
  ),
  (
    'd1111111-1111-4111-8111-111111111102',
    'c0000000-0000-4000-8000-000000000003',
    'e0000000-0000-4000-8000-000000000008',
    current_date,
    'pending_warehouse',
    null,
    true,
    null
  ),
  (
    'd1111111-1111-4111-8111-111111111103',
    'c0000000-0000-4000-8000-000000000004',
    'e0000000-0000-4000-8000-000000000008',
    current_date,
    'invoiced',
    'e0000000-0000-4000-8000-000000000011',
    true,
    'a0000000-0000-4000-8000-000000000002'
  ),
  (
    'd1111111-1111-4111-8111-111111111104',
    'c0000000-0000-4000-8000-000000000002',
    'e0000000-0000-4000-8000-000000000003',
    current_date,
    'confirmed',
    null,
    true,
    'a0000000-0000-4000-8000-000000000002'
  ),
  (
    'd1111111-1111-4111-8111-111111111105',
    'c0000000-0000-4000-8000-000000000005',
    'e0000000-0000-4000-8000-000000000007',
    current_date,
    'sent',
    'e0000000-0000-4000-8000-000000000011',
    true,
    'a0000000-0000-4000-8000-000000000001'
  )
on conflict (id) do update set
  status = excluded.status,
  packaging_by = excluded.packaging_by,
  is_demo = true,
  current_agent_id = excluded.current_agent_id;

insert into public.order_items (order_id, product_id, quantity, unit_price_cents) values
  ('d1111111-1111-4111-8111-111111111101', 'f0000000-0000-4000-8000-000000000001', 30, 649),
  ('d1111111-1111-4111-8111-111111111102', 'f0000000-0000-4000-8000-000000000002', 15, 899),
  ('d1111111-1111-4111-8111-111111111103', 'f0000000-0000-4000-8000-000000000001', 20, 649),
  ('d1111111-1111-4111-8111-111111111104', 'f0000000-0000-4000-8000-000000000004', 8, 1499),
  ('d1111111-1111-4111-8111-111111111105', 'f0000000-0000-4000-8000-000000000003', 12, 1199)
on conflict (order_id, product_id) do nothing;

update public.orders
set status = 'taken', current_agent_id = 'a0000000-0000-4000-8000-000000000001'
where id = 'd0000000-0000-4000-8000-000000000003';

update public.orders
set status = 'confirmed', current_agent_id = 'a0000000-0000-4000-8000-000000000002'
where id = 'd0000000-0000-4000-8000-000000000004';

delete from public.activity_events
where order_id in (
  'd1111111-1111-4111-8111-111111111101',
  'd1111111-1111-4111-8111-111111111102',
  'd1111111-1111-4111-8111-111111111103',
  'd1111111-1111-4111-8111-111111111104',
  'd1111111-1111-4111-8111-111111111105',
  'd0000000-0000-4000-8000-000000000003',
  'd0000000-0000-4000-8000-000000000004'
);

insert into public.activity_events (order_id, agent_id, event_type, from_status, to_status, summary) values
  ('d1111111-1111-4111-8111-111111111101', 'a0000000-0000-4000-8000-000000000001', 'status_change', 'pending_warehouse', 'packaging', 'Schrute Bot started packaging Lackawanna County order'),
  ('d1111111-1111-4111-8111-111111111102', null, 'note', null, 'pending_warehouse', 'Blue Cross order waiting in warehouse queue'),
  ('d1111111-1111-4111-8111-111111111103', 'a0000000-0000-4000-8000-000000000002', 'status_change', 'sent', 'invoiced', 'Halpert Bot issued invoice for Vance Refrigeration'),
  ('d1111111-1111-4111-8111-111111111104', 'a0000000-0000-4000-8000-000000000002', 'status_change', 'taken', 'confirmed', 'Halpert Bot confirmed Dunmore High School order'),
  ('d1111111-1111-4111-8111-111111111105', 'a0000000-0000-4000-8000-000000000001', 'status_change', 'pending_shipment', 'sent', 'Schrute Bot marked Scranton Business Park order as sent'),
  ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'status_change', 'new', 'taken', 'Schrute Bot took Blue Cross live order'),
  ('d0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 'status_change', 'taken', 'confirmed', 'Halpert Bot confirmed Vance Refrigeration live order');

insert into public.context_docs (id, title, body) values
  (
    'b0000000-0000-4000-8000-000000000001',
    'Dunder Mifflin company pack',
    $pack$
Dunder Mifflin Paper Company — Scranton branch.

Order statuses:
new → taken → confirmed → pending_warehouse → packaging → pending_shipment → sent → invoiced → paid
(cancelled is a side exit)

Mark who is working: set orders.current_agent_id to your agent id.
When status is packaging, also set packaging_by to a warehouse employee if required.
Log status changes in activity_events.

Agents:
- Schrute Bot a0000000-0000-4000-8000-000000000001
- Halpert Bot a0000000-0000-4000-8000-000000000002

Read: branches, departments, employees, products, clients, orders, order_items, inventory, agents, activity_events, context_docs.
Showcase: is_demo = true. Live: is_demo = false.
$pack$
  )
on conflict (id) do update set title = excluded.title, body = excluded.body;

alter table public.agents enable row level security;
alter table public.activity_events enable row level security;
alter table public.context_docs enable row level security;
alter table public.memberships enable row level security;

grant select on public.branches, public.departments, public.employees, public.products,
  public.clients, public.orders, public.order_items, public.inventory,
  public.agents, public.activity_events, public.context_docs to anon, authenticated;

grant insert, update on public.orders to authenticated;
grant insert on public.activity_events to authenticated;
grant update on public.agents to authenticated;
grant select on public.memberships to authenticated;

do $$
declare
  pol record;
begin
  for pol in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in (
        'branches','departments','employees','products','clients','orders','order_items',
        'inventory','agents','activity_events','context_docs','memberships'
      )
  loop
    execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

create policy "read branches" on public.branches for select to anon, authenticated using (true);
create policy "read departments" on public.departments for select to anon, authenticated using (true);
create policy "read employees" on public.employees for select to anon, authenticated using (true);
create policy "read products" on public.products for select to anon, authenticated using (true);
create policy "read clients" on public.clients for select to anon, authenticated using (true);
create policy "read orders" on public.orders for select to anon, authenticated using (true);
create policy "read order items" on public.order_items for select to anon, authenticated using (true);
create policy "read inventory" on public.inventory for select to anon, authenticated using (true);
create policy "read agents" on public.agents for select to anon, authenticated using (true);
create policy "read activity" on public.activity_events for select to anon, authenticated using (true);
create policy "read context" on public.context_docs for select to anon, authenticated using (true);
create policy "read memberships" on public.memberships for select to authenticated using (true);

create policy "bots update orders"
  on public.orders for update to authenticated
  using (true) with check (true);

create policy "bots update agents"
  on public.agents for update to authenticated
  using (true) with check (true);

create policy "bots insert activity"
  on public.activity_events for insert to authenticated
  with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agents'
  ) then
    alter publication supabase_realtime add table public.agents;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity_events'
  ) then
    alter publication supabase_realtime add table public.activity_events;
  end if;
end $$;
