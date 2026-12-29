create extension if not exists pg_cron;
select cron.schedule('rushless-maintenance','* * * * *','select rush.maintenance()');
alter publication supabase_realtime add table public.rush_updates;
