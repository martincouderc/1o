-- Confirming an order tells the warehouse. There is no pending-warehouse status.

update public.orders
set status = 'confirmed'
where status = 'pending_warehouse';

alter table private.order_agent_webhooks drop constraint order_agent_webhooks_event_check;

update private.order_agent_webhooks
set event = 'order_confirmed'
where event = 'pending_warehouse';

alter table private.order_agent_webhooks
  add constraint order_agent_webhooks_event_check
  check (event in ('order_created', 'order_confirmed'));

create or replace function private.orders_notify_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status::text = 'confirmed' and old.status::text is distinct from new.status::text then
    perform private.notify_order_agent(new.id, 'order_confirmed');
  end if;
  return new;
end;
$$;

revoke all on function private.orders_notify_confirmed() from public;
grant execute on function private.orders_notify_confirmed() to service_role, authenticated;

drop trigger if exists orders_notify_pending_warehouse on public.orders;
drop trigger if exists orders_notify_confirmed on public.orders;
drop function if exists private.orders_notify_pending_warehouse();

alter table public.orders drop constraint if exists orders_seller_check;
alter table public.orders drop constraint if exists orders_packaging_by_check;

alter type public.order_status rename to order_status_old;

create type public.order_status as enum (
  'new',
  'taken',
  'confirmed',
  'packaging',
  'pending_shipment',
  'sent',
  'invoiced',
  'paid',
  'cancelled'
);

alter table public.orders
  alter column status type public.order_status
  using (
    case status::text
      when 'pending_warehouse' then 'confirmed'
      else status::text
    end
  )::public.order_status;

drop type public.order_status_old;

grant usage on type public.order_status to authenticated, service_role;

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

create trigger orders_notify_confirmed
  after update of status on public.orders
  for each row
  execute function private.orders_notify_confirmed();
