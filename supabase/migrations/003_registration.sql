-- Apply once after the original RushLess setup.
begin;
create table rush.students (
  uid uuid primary key references auth.users(id) on delete cascade,
  roll text not null unique check (roll ~ '^(24|25|26)L3[15]A([0-9]{4}|[A-Z]{4})$'),
  admission_year int generated always as (2000 + left(roll,2)::int) stored,
  entry_type text generated always as (case substring(roll,5,1) when '1' then 'regular' else 'lateral' end) stored,
  department text generated always as (substring(roll,7,2)) stored,
  student_number text generated always as (right(roll,2)) stored,
  registered_at timestamptz not null default now(),
  active boolean not null default true
);
revoke all on rush.students from public, anon, authenticated;
alter table rush.students enable row level security;

create function rush.capture_student() returns trigger language plpgsql
security definer set search_path=pg_catalog,rush as $$
begin
  if new.raw_app_meta_data->>'rushless' is distinct from 'true'
    or lower(new.email) !~ '^(24|25|26)l3[15]a([0-9]{4}|[a-z]{4})@students[.]rushless[.]invalid$'
    then raise exception 'Invalid student registration'; end if;
  insert into rush.students(uid,roll) values(new.id,upper(split_part(new.email,'@',1))) on conflict(uid) do nothing;
  return new;
end $$;
revoke all on function rush.capture_student() from public,anon,authenticated;
create trigger rush_signup after insert or update of raw_app_meta_data on auth.users for each row
  when (new.raw_app_meta_data->>'rushless'='true' and lower(new.email) like '%@students.rushless.invalid')
  execute function rush.capture_student();

-- Preserve existing confirmed student profiles, excluding staff.
insert into rush.students(uid,roll)
select u.id,upper(split_part(u.email,'@',1)) from auth.users u cross join rush.campus c
where u.email_confirmed_at is not null and split_part(lower(u.email),'@',2)=c.email_domain
and lower(u.email) ~ '^(24|25|26)l3[15]a([0-9]{4}|[a-z]{4})@[^@]+$'
and not exists(select from rush.staff s where s.uid=u.id);

create or replace function public.rush(action text default 'read', body jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=pg_catalog,rush as $$
declare
 actor uuid:=auth.uid(); student_roll text; shop text; who text; t timestamp; d date; m integer;
 item rush.dishes; ticket rush.orders; supply_new integer; prices_new jsonb; step text:=body->>'step';
begin
 if actor is null or body is null or jsonb_typeof(body)<>'object' or octet_length(body::text)>16000 then raise exception 'Sign in again';end if;
 select s.role,s.outlet into who,shop from rush.staff s where s.uid=actor;
 if who is null then
  select st.roll into student_roll from rush.students st
  where st.uid=actor and st.active;
  if not found then raise exception 'No campus account'; end if;
  who:='student';
 end if;
 -- Serialize the two outlets' short writes so a shared session cannot allocate a token twice.
 if action<>'read' or exists(select from rush.orders where paid is null and state='Placed' and deadline<=rush.local_now()) then
  perform pg_advisory_xact_lock(247790);
  perform rush.expire(rush.local_now());
 end if;
 t:=rush.local_now(); d:=t::date; m:=floor(extract(epoch from t::time)/60);
 if action='book' and who='student' then
  perform rush.reserve(actor,t,body);
 elsif action='stock' and who='counter' then
  select f.* into item from rush.dishes f join rush.sessions se using(service)
    where f.id=(body->>'id')::int and f.outlet=shop and m between se.stock and se.ends and f.revision=(body->>'rev')::int;
  if not found then raise exception 'Stock window closed or changed. Refresh.';end if;
  supply_new:=(body->>'supply')::int;
  prices_new:=coalesce(body->'prices',item.prices);
  if (select array_agg(key order by key) from jsonb_each(prices_new)) is distinct from
     (select array_agg(key order by key) from jsonb_each(item.prices))
     or exists(select from jsonb_each(prices_new) where jsonb_typeof(value)<>'number' or value::text !~ '^[1-9][0-9]{0,5}$')
    then raise exception 'Check the portion prices'; end if;
  insert into rush.inventory as inv values(d,item.id,supply_new,supply_new)
   on conflict(day,dish) do update set supply=excluded.supply,available=inv.available+excluded.supply-inv.supply;
  update rush.dishes set prices=prices_new,active=coalesce((body->>'active')::boolean,active),revision=revision+1 where id=item.id;
 elsif action in ('pay','advance','cancel') then
  select * into ticket from rush.orders o where o.id=(body->>'id')::uuid and day=d and
   ((who='student' and o.owner_id=actor) or o.outlet=shop) for update;
  if not found or m>=1320 then raise exception 'Ticket unavailable';end if;
  if action='cancel' and who='student' then perform rush.release_ticket(ticket,'Cancelled');
  elsif action='pay' and who='counter' and ticket.state='Placed' and ticket.paid is null
    and body->>'method' in ('Cash','UPI') and t<ticket.deadline then
    update rush.orders set method=body->>'method',paid=t,pay_order=nextval('rush.payment_seq') where id=ticket.id;
  elsif action='advance' and who='kitchen' and ticket.paid is not null and
    (ticket.state,step) in (('Placed','Preparing'),('Preparing','Ready'),('Ready','Called'),('Called','Completed')) then
   -- First paid, first called. A called no-show cannot block later handoffs.
   if step<>'Completed' and exists(select from rush.orders o where o.day=d and o.service=ticket.service and o.outlet=shop
     and o.slot=ticket.slot and o.pay_order<ticket.pay_order and
     (o.state=ticket.state or (step='Called' and o.state in ('Placed','Preparing')))) then
    raise exception 'Serve the earlier payment first';
   end if;
   update rush.orders set state=step,collected=case when step='Completed' then t end where id=ticket.id;
   if step='Completed' then
    insert into rush.receipts values(ticket.owner_id,d,shop,ticket.lines,ticket.total,ticket.method,t);
   end if;
  else raise exception 'Action unavailable. Refresh the order.';end if;
 elsif action is distinct from 'read' then raise exception 'Action unavailable';
 end if;
 if action<>'read' then update public.rush_updates set revision=revision+1;end if;
 return jsonb_build_object(
 'day',d,'minute',m,'role',who,'roll',student_roll,'outlet',shop,
 'slots',coalesce((select jsonb_agg(to_jsonb(op)) from rush.options(m) op),'[]'),
 'menu',(select jsonb_agg(jsonb_build_object('id',f.id,'name',f.name,'outlet',f.outlet,'prices',f.prices,
   'rev',f.revision,'active',f.active,'service',f.service,'supply',coalesce(inv.supply,0),'left',coalesce(inv.available,0)) order by f.id)
   from rush.dishes f left join rush.inventory inv on inv.dish=f.id and inv.day=d where shop is null or shop=f.outlet),
 'orders',coalesce((select jsonb_agg(to_jsonb(o)-'owner_id' order by pay_order nulls last,token) from rush.orders o where day=d and
   ((who='student' and o.owner_id=actor) or (o.outlet=shop and (who='counter' or paid is not null)))),'[]'),
 'history',coalesce((select jsonb_agg(to_jsonb(h)-'owner_id' order by collected desc) from
    (select * from rush.receipts where owner_id=actor order by collected desc limit 100) h),'[]'),
 'reports',case when who='counter' then (select jsonb_agg(coalesce(r.stats,rush.stats(d-i,shop)) order by i)
   from generate_series(0,6) i left join rush.totals r on r.day=d-i and r.outlet=shop) else '[]'::jsonb end);
end $$;
commit;
select count(*) as registered_students from rush.students;
