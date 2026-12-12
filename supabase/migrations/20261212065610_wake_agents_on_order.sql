-- A new order tells the sales agent. The warehouse agent is told only when
-- the order becomes pending_warehouse. Demo orders are included.
-- Webhook secrets are rows in private.order_agent_webhooks, not in this file.

create schema if not exists extensions;
create extension if not exists pg_net with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to service_role, authenticated;

create table if not exists private.order_agent_webhooks (
  event text primary key check (event in ('order_created', 'pending_warehouse')),
  url text not null,
  secret text not null
);

alter table private.order_agent_webhooks enable row level security;
revoke all on table private.order_agent_webhooks from public, anon, authenticated, service_role;

create or replace function private.notify_order_agent(p_order_id uuid, p_event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hook record;
begin
  select url, secret into hook
  from private.order_agent_webhooks
  where event = p_event;

  if not found then
    return;
  end if;

  perform net.http_post(
    url := hook.url,
    body := jsonb_build_object('orderId', p_order_id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || hook.secret
    ),
    timeout_milliseconds := 8000
  );
end;
$$;

create or replace function private.orders_notify_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify_order_agent(new.id, 'order_created');
  return new;
end;
$$;

create or replace function private.orders_notify_pending_warehouse()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'pending_warehouse' and old.status is distinct from new.status then
    perform private.notify_order_agent(new.id, 'pending_warehouse');
  end if;
  return new;
end;
$$;

revoke all on function private.notify_order_agent(uuid, text) from public;
revoke all on function private.orders_notify_created() from public;
revoke all on function private.orders_notify_pending_warehouse() from public;

grant execute on function private.orders_notify_created() to service_role, authenticated;
grant execute on function private.orders_notify_pending_warehouse() to service_role, authenticated;

drop trigger if exists orders_notify_created on public.orders;
create trigger orders_notify_created
  after insert on public.orders
  for each row
  execute function private.orders_notify_created();

drop trigger if exists orders_notify_pending_warehouse on public.orders;
create trigger orders_notify_pending_warehouse
  after update of status on public.orders
  for each row
  execute function private.orders_notify_pending_warehouse();
