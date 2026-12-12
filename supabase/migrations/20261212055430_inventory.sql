-- Physical warehouse stock. Open orders are reserved at read time, not deducted here.
-- Signed-in staff can read. Writes stay on service_role.

create table public.inventory (
  product_id uuid primary key references public.products (id),
  quantity_on_hand integer not null check (quantity_on_hand >= 0)
);

grant select on public.inventory to authenticated;
grant select, insert, update, delete on public.inventory to service_role;

alter table public.inventory enable row level security;

create policy "staff can read inventory"
  on public.inventory for select to authenticated using (true);

insert into public.inventory (product_id, quantity_on_hand) values
  ('f0000000-0000-4000-8000-000000000001', 80),
  ('f0000000-0000-4000-8000-000000000002', 30),
  ('f0000000-0000-4000-8000-000000000003', 40),
  ('f0000000-0000-4000-8000-000000000004', 50),
  ('f0000000-0000-4000-8000-000000000005', 8);
