-- orders.status is an enum, so a value outside the order path cannot be stored.

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders drop constraint if exists orders_seller_check;
alter table public.orders drop constraint if exists orders_packaging_by_check;

create type public.order_status as enum (
  'new',
  'taken',
  'confirmed',
  'pending_warehouse',
  'packaging',
  'pending_shipment',
  'sent',
  'invoiced',
  'paid',
  'cancelled'
);

alter table public.orders
  alter column status type public.order_status
  using status::public.order_status;

alter table public.orders
  add constraint orders_seller_check
  check (
    (status = 'new' and sold_by is null)
    or status = 'cancelled'
    or (status not in ('new', 'cancelled') and sold_by is not null)
  );

alter table public.orders
  add constraint orders_packaging_by_check
  check (status <> 'packaging' or packaging_by is not null);

grant usage on type public.order_status to authenticated, service_role;
