-- An order moves from new to paid. Sales confirms it, the warehouse packs and
-- sends it, and accounting invoices and collects. Stock is reserved from
-- confirmation until send. Former open orders were already confirmed.
-- Former fulfilled orders were finished, so they are paid.

alter table public.orders drop constraint if exists orders_status_check;

update public.orders set status = 'confirmed' where status = 'open';
update public.orders set status = 'paid' where status = 'fulfilled';

alter table public.orders
  add constraint orders_status_check
  check (status in (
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
  ));

alter table public.orders alter column sold_by drop not null;

alter table public.orders
  add constraint orders_seller_check
  check (
    (status = 'new' and sold_by is null)
    or status = 'cancelled'
    or (status not in ('new', 'cancelled') and sold_by is not null)
  );
