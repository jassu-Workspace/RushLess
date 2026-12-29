-- RushLess initial setup. Run once in the intended Supabase project's SQL Editor.
-- Requires an unused rush schema. Does not create login credentials.
-- The default .invalid email domain supports preconfirmed test accounts only.
-- For real registration, configure the institution's verified email suffix below.
begin;
-- API entry point: public.rush(). Everything else stays private.
create schema rush;
revoke all on schema rush from public, anon, authenticated;
create function rush.local_now() returns timestamp language sql volatile as
$$ select clock_timestamp() at time zone 'Asia/Kolkata' $$;

-- This domain must issue one verified mailbox per roll for a campus rollout.
create table rush.campus (singleton boolean primary key default true check(singleton), email_domain text not null);
insert into rush.campus(email_domain) values ('students.rushless.invalid');

create table rush.staff (
 uid uuid primary key references auth.users on delete cascade,
 role text not null check(role in ('counter','kitchen')),
 outlet text not null check(outlet in ('Annapurna','Food Bite'))
);
create table rush.sessions(service text primary key, stock int, opens int, cutoff int, starts int, ends int, slots int[], capacity int default 100);
insert into rush.sessions(service,stock,opens,cutoff,starts,ends,slots) values
('Tiffins',390,450,640,480,660,'{495,600}'),
('Lunch',615,700,840,735,845,'{735,785}'),
('Snacks',750,840,1030,870,1050,'{870}');
create table rush.dishes(id int primary key, name text not null, service text not null references rush.sessions,
 outlet text not null, prices jsonb not null, active boolean not null default true, revision int not null default 0);
insert into rush.dishes(id,name,service,outlet,prices) values
(0,'Puri','Tiffins','Annapurna','{"2":3000}'),
(1,'Idli','Tiffins','Annapurna','{"4":2000,"5":2500,"6":3000}'),
(2,'Plain dosa','Tiffins','Annapurna','{"1":2500}'),
(3,'Onion bonda','Tiffins','Annapurna','{"3":2000,"4":2500,"5":3000}'),
(4,'Mysore bonda','Tiffins','Annapurna','{"3":2000,"4":2500,"5":3000}'),
(5,'Onion dosa','Tiffins','Annapurna','{"1":3000}'),
(6,'Masala dosa','Tiffins','Annapurna','{"1":3000}'),
(7,'Vada','Tiffins','Annapurna','{"3":2500,"4":3000}'),
(8,'Meals','Lunch','Annapurna','{"1":7000}'),
(9,'Fried rice','Lunch','Food Bite','{"1":7000}'),
(10,'Egg fried rice','Lunch','Food Bite','{"1":8000}'),
(11,'Chicken fried rice','Lunch','Food Bite','{"1":10000}'),
(12,'Dum biryani','Lunch','Food Bite','{"1":16000}'),
(13,'Fry biryani','Lunch','Food Bite','{"1":18000}'),
(14,'Boneless biryani','Lunch','Food Bite','{"1":22000}'),
(15,'Veg Manchuria','Snacks','Food Bite','{"1":6000}'),
(16,'Chicken Manchuria','Snacks','Food Bite','{"1":12000}'),
(17,'Chilli chicken','Snacks','Food Bite','{"1":12000}'),
(18,'Veg noodles','Snacks','Food Bite','{"1":4000}'),
(19,'Egg noodles','Snacks','Food Bite','{"1":5000}'),
(20,'Egg roll','Snacks','Food Bite','{"1":5000}'),
(21,'Chicken roll','Snacks','Food Bite','{"1":6000}'),
(22,'Chicken noodles','Snacks','Food Bite','{"1":7000}');

create table rush.inventory(day date, dish int references rush.dishes, supply int not null check(supply between 0 and 50000),
 available int not null check(available between 0 and supply), primary key(day,dish));
create table rush.requests(day date, owner_id uuid, request uuid, payload jsonb not null,primary key(day,owner_id,request));
create sequence rush.payment_seq;
create table rush.orders(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null, day date not null, service text not null,
 outlet text not null, token int not null check(token between 1 and 999),slot int not null,pickup int not null,
 deadline timestamp not null, lines jsonb not null,total int not null check(total>0), state text not null default 'Placed',
 method text check(method in ('Cash','UPI')), paid timestamp, pay_order bigint, collected timestamp,unique(day,service,token));
create index by_owner on rush.orders(owner_id,day);
create index by_staff on rush.orders(outlet,day,paid);
create table rush.receipts(owner_id uuid not null,day date not null,outlet text not null,lines jsonb not null,total int not null,method text not null,collected timestamp not null);
create index receipt_owner on rush.receipts(owner_id,collected desc);
create table rush.totals(day date,outlet text,stats jsonb not null,primary key(day,outlet));
-- Only publish a version signal. No customer or order data enters the broadcast.
create table public.rush_updates(id int primary key,revision bigint not null);
insert into public.rush_updates values (1,0);
alter table public.rush_updates enable row level security;
revoke all on public.rush_updates from anon,authenticated;
grant select on public.rush_updates to authenticated;
create policy read_signal on public.rush_updates for select to authenticated using (true);

create function rush.options(m int) returns table(service text,slot int,deadline int) language sql stable as $$
 select s.service,x,least(s.ends,(case when x=0 then m else x end)+15)
 from rush.sessions s cross join lateral unnest(s.slots||array[0]) x
 where m between opens and cutoff and
 ((x=0 and m>=starts) or (x>0 and m<=x-(case when s.service='Snacks' then 1 else 5 end)))
 order by s.starts,x desc
$$;

create function rush.release_ticket(ticket rush.orders, reason text) returns void language plpgsql as $$
declare l jsonb;
begin
 update rush.orders set state=reason where id=ticket.id and state='Placed' and paid is null;
 if not found then raise exception 'Reservation already closed'; end if;
 for l in select * from jsonb_array_elements(ticket.lines) loop
  update rush.inventory set available=available+(l->>'units')::int where day=ticket.day and dish=(l->>'id')::int;
 end loop;
end $$;

create function rush.expire(at_time timestamp) returns void language plpgsql as $$
declare ticket rush.orders;
begin
 for ticket in select * from rush.orders where deadline<=at_time and state='Placed' and paid is null for update loop
  perform rush.release_ticket(ticket,'Expired');
 end loop;
end $$;

create function rush.stats(d date, shop text) returns jsonb language sql stable as $$
 with sales as (select * from rush.orders where day=d and outlet=shop),
 items as (select line->>'name' as name,sum((line->>'qty')::int) as qty
 from sales cross join lateral jsonb_array_elements(lines) line where paid is not null group by 1)
 select jsonb_build_object('day',d,'outlet',shop,'orders',count(*),'paid',count(paid),
 'revenue',coalesce(sum(total) filter(where paid is not null),0),'cash',coalesce(sum(total) filter(where method='Cash'),0),
 'collected',count(collected),'missed',count(paid)-count(collected),
 'demand',coalesce((select jsonb_object_agg(name,qty) from items),'{}')) from sales
$$;
create function rush.maintenance() returns void language plpgsql security definer set search_path=pg_catalog,rush as $$
declare t timestamp; last_day date;
begin
 perform pg_advisory_xact_lock(247790);
 t:=rush.local_now();
 perform rush.expire(t);
 last_day:=(t-interval '22 hours')::date;
 insert into rush.totals select day,outlet,rush.stats(day,outlet) from (select distinct day,outlet from rush.orders where day<=last_day) shops
 on conflict(day,outlet) do nothing;
 if exists(select from rush.totals t1 join (select distinct day,outlet from rush.orders where day<=last_day) o using(day,outlet)
   where t1.stats is distinct from rush.stats(o.day,o.outlet))
 then raise exception 'Daily totals do not reconcile'; end if;
 delete from rush.orders where day<=last_day;
 delete from rush.requests where day<=last_day;
 delete from rush.inventory where day<=last_day;
end $$;

create function rush.reserve(uid uuid,t timestamp,b jsonb) returns void language plpgsql as $$
declare
 d date:=t::date; m integer:=floor(extract(epoch from t::time)/60);
 pick integer:=(b->>'slot')::int; req uuid:=(b->>'request')::uuid;
 line jsonb; item rush.dishes; qty int; price int; portion int; units int;
 service_name text; shop text; deadline_min integer; contents jsonb:='[]'; next_token int; cart jsonb; capacity_limit int;
begin
 if (b->>'day')::date is distinct from d or req is null or
 jsonb_typeof(b->'lines') is distinct from 'array' or jsonb_array_length(b->'lines') not between 1 and 30
 then raise exception 'Review your cart and date'; end if;
 if exists(select from rush.requests r where r.owner_id=uid and r.day=d and r.request=req and payload=b) then return; end if;
 insert into rush.requests values(d,uid,req,b);
 for line in select * from jsonb_array_elements(b->'lines') loop
  select * into item from rush.dishes where id=(line->>'id')::int and active;
  if not found then raise exception 'Dish no longer available'; end if;
  service_name:=coalesce(service_name,item.service);
  if item.service<>service_name then raise exception 'Choose one meal period'; end if;
  qty:=(line->>'qty')::int;
  price:=(line->>'price')::int;
  select key::int into portion from jsonb_each_text(item.prices)
   where value::int=price and (line->>'size' is null or key::int=(line->>'size')::int);
  if portion is null or qty is null or qty not between 1 and 20 then raise exception 'Price or portion changed. Review your cart.'; end if;
  units:=qty*case when item.id in (1,3,4,7) then portion else 1 end;
  update rush.inventory set available=available-units where day=d and dish=item.id and available>=units;
  if not found then raise exception 'Not enough % remaining. Review your cart.',item.name; end if;
  contents:=contents||jsonb_build_object('id',item.id,'name',item.name,'outlet',item.outlet,'size',portion,'price',price,'qty',qty,'units',units);
 end loop;
 select op.deadline into deadline_min from rush.options(m) op where op.service=service_name and op.slot=pick;
 if not found then raise exception 'Pickup closed. Choose a new time.';end if;
 select capacity into capacity_limit from rush.sessions where service=service_name;
 select coalesce(max(token),0) into next_token from rush.orders where day=d and service=service_name;
 for shop in select distinct value->>'outlet' from jsonb_array_elements(contents) order by 1 loop
  if (select count(*) from rush.orders where day=d and service=service_name and outlet=shop and slot=pick
      and state not in ('Expired','Cancelled','Completed'))>=capacity_limit then raise exception 'Pickup full'; end if;
  next_token:=next_token+1;
  if next_token>999 then raise exception 'No more tokens this session';end if;
  select jsonb_agg(value) into cart from jsonb_array_elements(contents) where value->>'outlet'=shop;
  insert into rush.orders(owner_id,day,service,outlet,token,slot,pickup,deadline,lines,total)
   values(uid,d,service_name,shop,next_token,pick,coalesce(nullif(pick,0),m),
   d+deadline_min*interval '1 minute',cart,(select sum((value->>'price')::int*(value->>'qty')::int) from jsonb_array_elements(cart)));
 end loop;
end $$;

create function public.rush(action text default 'read', body jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=pg_catalog,rush as $$
declare
 actor uuid:=auth.uid(); student_roll text; shop text; who text; t timestamp; d date; m integer;
 item rush.dishes; ticket rush.orders; supply_new integer; prices_new jsonb; step text:=body->>'step';
begin
 if actor is null or body is null or jsonb_typeof(body)<>'object' or octet_length(body::text)>16000 then raise exception 'Sign in again';end if;
 select s.role,s.outlet into who,shop from rush.staff s where s.uid=actor;
 if who is null then
  select upper(split_part(u.email,'@',1)) into student_roll from auth.users u cross join rush.campus campus where u.id=actor
   and lower(u.email) ~ '^(24|25|26)l3[15]a([0-9]{4}|[a-z]{4})@[^@]+$'
   and split_part(lower(u.email),'@',2)=campus.email_domain and u.email_confirmed_at is not null;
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
revoke all on all functions in schema rush from public,anon,authenticated;
revoke all on function public.rush(text,jsonb) from public,anon;
grant execute on function public.rush(text,jsonb) to authenticated;

-- The registration form needs the campus email suffix before authentication.
-- No student email addresses, staff details or account existence are exposed.
create function public.rush_student_domain() returns text
language sql stable security definer set search_path=pg_catalog,rush as $$
  select email_domain from rush.campus where singleton
$$;
revoke all on function public.rush_student_domain() from public;
grant execute on function public.rush_student_domain() to anon,authenticated;
create extension if not exists pg_cron;
select cron.schedule('rushless-maintenance','* * * * *','select rush.maintenance()');
alter publication supabase_realtime add table public.rush_updates;
-- Optional configuration. Only replace and uncomment for a verified campus domain.
-- update rush.campus set email_domain = 'replace.example' where singleton;
-- Create staff accounts through Supabase Auth first. Use their actual UUIDs.
-- insert into rush.staff(uid,role,outlet) values
-- ('UUID1','counter','Annapurna'), ('UUID2','kitchen','Annapurna'),
-- ('UUID3','counter','Food Bite'), ('UUID4','kitchen','Food Bite');
commit;
select public.rush_student_domain() as configured_domain,
       (select count(*) from rush.dishes) as dishes,
       (select count(*) from rush.sessions) as services;
