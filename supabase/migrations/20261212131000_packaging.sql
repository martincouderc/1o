-- Warehouse staff claim an open order while they package it.
-- Packaging orders still reserve stock; the paper has not shipped.

alter table public.orders drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in ('open', 'packaging', 'fulfilled', 'cancelled'));

alter table public.orders
  add column packaging_by uuid references public.employees (id);

alter table public.orders
  add constraint orders_packaging_by_check
  check (status <> 'packaging' or packaging_by is not null);

create index orders_packaging_by_idx on public.orders (packaging_by);
