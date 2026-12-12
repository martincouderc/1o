-- A packed order can be booked with Dunder Haul Lines, a fake parcel carrier.

alter table public.orders
  add column carrier text,
  add column tracking_number text,
  add column estimated_delivery date;

alter table public.orders
  add constraint orders_tracking_number_key unique (tracking_number);

alter table public.orders
  add constraint orders_tracking_check
  check (
    (carrier is null and tracking_number is null and estimated_delivery is null)
    or (carrier is not null and tracking_number is not null and estimated_delivery is not null)
  );
