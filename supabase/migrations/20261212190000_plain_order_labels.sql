-- Plain-English catalog labels + readable new-order activity copy.

update public.products set name = 'White copy paper', sku = 'DM-PAPER-WHITE' where id = 'f0000000-0000-4000-8000-000000000001';
update public.products set name = 'Thick copy paper', sku = 'DM-PAPER-THICK' where id = 'f0000000-0000-4000-8000-000000000002';
update public.products set name = 'Color paper', sku = 'DM-PAPER-COLOR' where id = 'f0000000-0000-4000-8000-000000000003';
update public.products set name = 'Heavy cardstock', sku = 'DM-CARDSTOCK' where id = 'f0000000-0000-4000-8000-000000000004';
update public.products set name = 'Yellow legal pads', sku = 'DM-LEGAL-PADS' where id = 'f0000000-0000-4000-8000-000000000005';

update public.clients set name = 'County office' where id = 'c0000000-0000-4000-8000-000000000001';
update public.clients set name = 'Dunmore High' where id = 'c0000000-0000-4000-8000-000000000002';
update public.clients set name = 'Blue Cross' where id = 'c0000000-0000-4000-8000-000000000003';
update public.clients set name = 'Vance Refrigeration' where id = 'c0000000-0000-4000-8000-000000000004';
update public.clients set name = 'Business Park' where id = 'c0000000-0000-4000-8000-000000000005';

drop function if exists public.drop_fake_order(boolean);

create or replace function public.drop_fake_order(p_is_demo boolean default true)
returns table (
  order_id uuid,
  client_name text,
  product_name text,
  quantity integer,
  unit_price_cents integer,
  line_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client record;
  v_order_id uuid;
  v_line_count integer;
  v_first_product text;
  v_first_qty integer;
  v_first_price integer;
  v_product record;
  v_qty integer;
  v_names text[];
  v_readable text;
begin
  select c.id, c.name into v_client from public.clients c order by random() limit 1;
  if v_client.id is null then raise exception 'No clients in the catalog'; end if;

  v_line_count := least(
    2 + floor(random() * 3)::integer,
    greatest(2, (select count(*)::integer from public.products))
  );

  insert into public.orders (client_id, sold_by, ordered_on, status, packaging_by, is_demo, current_agent_id)
  values (v_client.id, null, current_date, 'new', null, coalesce(p_is_demo, true), null)
  returning id into v_order_id;

  v_names := array[]::text[];

  for v_product in
    select p.id, p.name, p.unit_price_cents
    from public.products p
    order by random()
    limit v_line_count
  loop
    v_qty := 5 + floor(random() * 26)::integer;
    insert into public.order_items (order_id, product_id, quantity, unit_price_cents)
    values (v_order_id, v_product.id, v_qty, v_product.unit_price_cents);

    v_names := array_append(v_names, v_product.name);

    if v_first_product is null then
      v_first_product := v_product.name;
      v_first_qty := v_qty;
      v_first_price := v_product.unit_price_cents;
    end if;
  end loop;

  if coalesce(array_length(v_names, 1), 0) = 0 then
    delete from public.orders where id = v_order_id;
    raise exception 'No products in the catalog';
  end if;

  if array_length(v_names, 1) = 1 then
    v_readable := v_names[1];
  elsif array_length(v_names, 1) = 2 then
    v_readable := v_names[1] || ' and ' || v_names[2];
  else
    v_readable := array_to_string(v_names[1:array_length(v_names, 1) - 1], ', ')
      || ', and ' || v_names[array_length(v_names, 1)];
  end if;

  insert into public.activity_events (summary, order_id, event_type)
  values (
    format(
      'New order from %s — %s. Waiting at Reception.',
      v_client.name,
      v_readable
    ),
    v_order_id,
    'note'
  );

  order_id := v_order_id;
  client_name := v_client.name;
  product_name := v_first_product;
  quantity := v_first_qty;
  unit_price_cents := v_first_price;
  line_count := array_length(v_names, 1);
  return next;
end;
$$;

revoke all on function public.drop_fake_order(boolean) from public;
grant execute on function public.drop_fake_order(boolean) to anon, authenticated;
