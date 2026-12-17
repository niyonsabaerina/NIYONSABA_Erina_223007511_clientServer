-- OPTIONAL. Run AFTER `python manage.py migrate`.
-- Django is your only gatekeeper, so close Supabase's public REST API on every table.
-- Django still works: it connects as the database owner, which bypasses RLS.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
-- remove the open read policy left over from the earlier direct-from-browser setup
drop policy if exists "public can view guides" on guides;
