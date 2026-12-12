-- Board button: drop a new order for bots to claim (status=new, no seller).
create or replace function public.drop_fake_order(p_is_demo boolean default true)
returns table (
  order_id uuid,
  client_name text,
  product_name text,
  quantity integer,
  unit_price_cents integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client record;
  v_product record;
  v_qty integer;
  v_order_id uuid;
begin
  select c.id, c.name
  into v_client
  from public.clients c
  order by random()
  limit 1;

  if v_client.id is null then
    raise exception 'No clients in the catalog';
  end if;

  select p.id, p.name, p.unit_price_cents
  into v_product
  from public.products p
  order by random()
  limit 1;

  if v_product.id is null then
    raise exception 'No products in the catalog';
  end if;

  v_qty := 5 + floor(random() * 26)::integer; -- 5..30

  insert into public.orders (
    client_id,
    sold_by,
    ordered_on,
    status,
    packaging_by,
    is_demo,
    current_agent_id
  )
  values (
    v_client.id,
    null,
    current_date,
    'new',
    null,
    coalesce(p_is_demo, true),
    null
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, quantity, unit_price_cents)
  values (v_order_id, v_product.id, v_qty, v_product.unit_price_cents);

  insert into public.activity_events (summary, order_id, event_type)
  values (
    format(
      'Fake order dropped for %s — %s × %s. Waiting for a bot to take it.',
      v_client.name,
      v_qty,
      v_product.name
    ),
    v_order_id,
    'note'
  );

  order_id := v_order_id;
  client_name := v_client.name;
  product_name := v_product.name;
  quantity := v_qty;
  unit_price_cents := v_product.unit_price_cents;
  return next;
end;
$$;

revoke all on function public.drop_fake_order(boolean) from public;
grant execute on function public.drop_fake_order(boolean) to anon, authenticated;
