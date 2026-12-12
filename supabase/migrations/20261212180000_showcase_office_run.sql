-- Presentation runner: advance demo orders through the Scranton pipeline.
-- Matches remote enum: new → taken → confirmed → packaging → pending_shipment → sent → invoiced → paid

create or replace function public.run_showcase_tick()
returns table (
  order_id uuid,
  client_name text,
  from_status text,
  to_status text,
  actor_name text,
  summary text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_next text;
  v_agent uuid;
  v_seller uuid;
  v_packer uuid;
  v_client text;
  v_actor text;
  v_summary text;
  v_open_new int;
  v_jim uuid := 'e0000000-0000-4000-8000-000000000004';
  v_dwight uuid := 'e0000000-0000-4000-8000-000000000003';
  v_phyllis uuid := 'e0000000-0000-4000-8000-000000000008';
  v_stanley uuid := 'e0000000-0000-4000-8000-000000000007';
  v_darryl uuid := 'e0000000-0000-4000-8000-000000000011';
  v_schrute uuid := 'a0000000-0000-4000-8000-000000000001';
  v_halpert uuid := 'a0000000-0000-4000-8000-000000000002';
begin
  with ranked as (
    select id, row_number() over (order by ordered_on desc, id) as rn
    from public.orders
    where is_demo and status = 'new' and sold_by is null and current_agent_id is null
  )
  update public.orders o
  set status = 'cancelled'
  from ranked r
  where o.id = r.id and r.rn > 3;

  select count(*)::int into v_open_new
  from public.orders
  where is_demo and status = 'new';

  select o.id, o.status::text as status, o.sold_by, o.packaging_by, o.current_agent_id, c.name
  into v_order
  from public.orders o
  join public.clients c on c.id = o.client_id
  where o.is_demo
    and o.status in (
      'new','taken','confirmed','packaging','pending_shipment','sent','invoiced'
    )
  order by
    case o.status::text
      when 'invoiced' then 1
      when 'sent' then 2
      when 'pending_shipment' then 3
      when 'packaging' then 4
      when 'confirmed' then 5
      when 'taken' then 6
      when 'new' then 7
      else 8
    end,
    random()
  limit 1;

  if v_order.id is null then
    perform public.drop_fake_order(true);
    select o.id, o.status::text as status, o.sold_by, o.packaging_by, o.current_agent_id, c.name
    into v_order
    from public.orders o
    join public.clients c on c.id = o.client_id
    where o.is_demo and o.status = 'new'
    order by o.ordered_on desc
    limit 1;
  elsif v_open_new = 0 and random() < 0.25 then
    perform public.drop_fake_order(true);
  end if;

  if v_order.id is null then
    return;
  end if;

  v_client := v_order.name;
  v_next := case v_order.status
    when 'new' then 'taken'
    when 'taken' then 'confirmed'
    when 'confirmed' then 'packaging'
    when 'packaging' then 'pending_shipment'
    when 'pending_shipment' then 'sent'
    when 'sent' then 'invoiced'
    when 'invoiced' then 'paid'
    else null
  end;

  if v_next is null then
    return;
  end if;

  v_seller := v_order.sold_by;
  v_packer := v_order.packaging_by;
  v_agent := v_order.current_agent_id;

  if v_next = 'taken' then
    v_seller := (array[v_jim, v_dwight, v_phyllis, v_stanley])[1 + floor(random() * 4)::int];
    v_agent := case when random() < 0.55 then v_schrute else v_halpert end;
    v_actor := case when v_agent = v_schrute then 'Schrute Bot' else 'Halpert Bot' end;
    v_summary := format('%s took %s — moved to Sales.', v_actor, v_client);
  elsif v_next = 'confirmed' then
    v_agent := coalesce(v_agent, v_halpert);
    v_actor := case when v_agent = v_schrute then 'Schrute Bot' else 'Halpert Bot' end;
    v_summary := format('%s confirmed %s.', v_actor, v_client);
  elsif v_next = 'packaging' then
    v_packer := v_darryl;
    v_agent := v_schrute;
    v_actor := 'Schrute Bot';
    v_summary := format('Warehouse packing %s (Darryl + Schrute Bot).', v_client);
  elsif v_next = 'pending_shipment' then
    v_packer := coalesce(v_packer, v_darryl);
    v_agent := v_schrute;
    v_actor := 'Darryl Philbin';
    v_summary := format('%s ready to ship.', v_client);
  elsif v_next = 'sent' then
    v_packer := coalesce(v_packer, v_darryl);
    v_agent := v_schrute;
    v_actor := 'Schrute Bot';
    v_summary := format('%s marked %s as sent.', v_actor, v_client);
  elsif v_next = 'invoiced' then
    v_agent := v_halpert;
    v_actor := 'Halpert Bot';
    v_summary := format('%s invoiced %s — Accounting desk.', v_actor, v_client);
  elsif v_next = 'paid' then
    v_agent := null;
    v_actor := 'Angela Martin';
    v_summary := format('%s paid. Closed.', v_client);
  end if;

  update public.orders
  set
    status = v_next::public.order_status,
    sold_by = coalesce(v_seller, sold_by),
    packaging_by = case
      when v_next in ('packaging','pending_shipment','sent') then coalesce(v_packer, packaging_by)
      else packaging_by
    end,
    current_agent_id = v_agent
  where id = v_order.id;

  insert into public.activity_events (order_id, agent_id, event_type, from_status, to_status, summary)
  values (
    v_order.id,
    v_agent,
    'status_change',
    v_order.status,
    v_next,
    v_summary
  );

  order_id := v_order.id;
  client_name := v_client;
  from_status := v_order.status;
  to_status := v_next;
  actor_name := v_actor;
  summary := v_summary;
  return next;
end;
$$;

revoke all on function public.run_showcase_tick() from public;
grant execute on function public.run_showcase_tick() to anon, authenticated;

with ranked as (
  select id, row_number() over (order by ordered_on desc, id) as rn
  from public.orders
  where is_demo and status = 'new' and sold_by is null and current_agent_id is null
)
update public.orders o
set status = 'cancelled'
from ranked r
where o.id = r.id and r.rn > 3;
