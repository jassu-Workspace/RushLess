-- Apply after 003. Keep individual feedback and demand until daily cleanup.
begin;
alter table rush.orders add column ready_at timestamp;
create function rush.record_ready() returns trigger language plpgsql set search_path=pg_catalog,rush as $$
begin
 if new.state='Ready' and old.state is distinct from 'Ready' then new.ready_at:=rush.local_now(); end if;
 return new;
end $$;
create trigger rush_record_ready before update of state on rush.orders for each row execute function rush.record_ready();
create table rush.wishes(day date not null, owner_id uuid not null, dish int not null references rush.dishes, primary key(day,owner_id,dish));
create table rush.feedback(day date not null, owner_id uuid not null, order_id uuid not null, dish int not null references rush.dishes, rating text not null check(rating in ('Good','Cold','Stale','Too little')), primary key(order_id,dish));
revoke all on rush.wishes,rush.feedback from public,anon,authenticated;
alter table rush.wishes enable row level security;
alter table rush.feedback enable row level security;
alter function public.rush(text,jsonb) rename to rush_base;
revoke all on function public.rush_base(text,jsonb) from public,anon,authenticated;
create function public.rush(action text default 'read', body jsonb default '{}') returns jsonb language plpgsql security definer set search_path=pg_catalog,rush as $$
declare actor uuid:=auth.uid(); snapshot jsonb; who text; shop text; today date:=rush.local_now()::date; item int; ticket rush.orders; chosen_rating text;
begin
 if actor is null or body is null or jsonb_typeof(body)<>'object' or octet_length(body::text)>16000 then raise exception 'Sign in again'; end if;
 select role,outlet into who,shop from rush.staff where uid=actor;
 if who is null then
   if not exists(select from rush.students where uid=actor and active) then raise exception 'No campus account'; end if;
   who:='student';
 end if;
 if action='wish' and who='student' then
   item:=(body->>'dish')::int;
   if not exists(select from rush.dishes f left join rush.inventory i on i.dish=f.id and i.day=today where f.id=item and f.active and coalesce(i.available,0)=0) then raise exception 'Dish is available'; end if;
   insert into rush.wishes values(today,actor,item) on conflict do nothing;
   update public.rush_updates set revision=revision+1;
 elsif action='feedback' and who='student' then
   item:=(body->>'dish')::int; chosen_rating:=body->>'rating';
   select * into ticket from rush.orders where id=(body->>'id')::uuid and owner_id=actor and day=today and state='Completed';
   if not found or chosen_rating not in ('Good','Cold','Stale','Too little') or not exists(select from jsonb_array_elements(ticket.lines) l where (l->>'id')::int=item) then raise exception 'Feedback unavailable'; end if;
   insert into rush.feedback values(today,actor,ticket.id,item,chosen_rating) on conflict(order_id,dish) do update set rating=excluded.rating;
   update public.rush_updates set revision=revision+1;
 elsif action in ('wish','feedback') then raise exception 'Action unavailable';
 end if;
 snapshot:=public.rush_base(case when action in ('wish','feedback') then 'read' else action end,case when action in ('wish','feedback') then '{}'::jsonb else body end);
 return snapshot || jsonb_build_object(
 'rushCounts',coalesce((select jsonb_agg(jsonb_build_object('service',service,'slot',slot,'count',n)) from (select service,slot,count(*) n from rush.orders where day=today and state not in ('Cancelled','Expired') group by service,slot) q),'[]'::jsonb),
 'wishes',case when who='counter' then coalesce((select jsonb_agg(jsonb_build_object('dish',f.name,'count',q.n)) from (select dish,count(*) n from rush.wishes where day=today group by dish) q join rush.dishes f on f.id=q.dish where f.outlet=shop),'[]'::jsonb) else '[]'::jsonb end,
 'feedback',case when who='counter' then coalesce((select jsonb_agg(jsonb_build_object('dish',f.name,'rating',q.rating,'count',q.n)) from (select dish,rating,count(*) n from rush.feedback where day=today group by dish,rating) q join rush.dishes f on f.id=q.dish where f.outlet=shop),'[]'::jsonb) else '[]'::jsonb end,
 'averageReadySeconds',case when who='counter' then (select round(avg(extract(epoch from ready_at-paid))) from rush.orders where day=today and outlet=shop and ready_at is not null and paid is not null) else null end);
end $$;
revoke all on function public.rush(text,jsonb) from public,anon;
grant execute on function public.rush(text,jsonb) to authenticated;
alter function rush.maintenance() rename to maintenance_base;
create function rush.maintenance() returns void language plpgsql security definer set search_path=pg_catalog,rush as $$
begin
 perform rush.maintenance_base();
 if extract(hour from rush.local_now())>=22 then delete from rush.wishes where day<=rush.local_now()::date; delete from rush.feedback where day<=rush.local_now()::date; end if;
 delete from rush.wishes where day<rush.local_now()::date;
 delete from rush.feedback where day<rush.local_now()::date;
end $$;
revoke all on function rush.maintenance() from public,anon,authenticated;
commit;
