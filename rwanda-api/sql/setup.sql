-- Run in Supabase > SQL Editor. Safe to run more than once.
-- (Your guides, profiles and bookings tables already exist; this only adds what's missing.)

-- 1. Guide columns the site uses
alter table guides
  add column if not exists location text,
  add column if not exists bio text,
  add column if not exists user_id uuid references auth.users(id) on delete set null;

-- 2. Keys and NOT NULL rules
delete from bookings where tourist_id not in (select id from auth.users) or guide_id not in (select id from guides);
alter table profiles drop constraint if exists profiles_user_fk;
alter table bookings drop constraint if exists bookings_guide_fk;
alter table bookings drop constraint if exists bookings_tourist_fk;
alter table bookings drop constraint if exists one_booking_per_day;
alter table profiles add constraint profiles_user_fk foreign key (id) references auth.users(id) on delete cascade;
alter table bookings add constraint bookings_guide_fk foreign key (guide_id) references guides(id) on delete cascade;
alter table bookings add constraint bookings_tourist_fk foreign key (tourist_id) references auth.users(id) on delete cascade;
alter table bookings add constraint one_booking_per_day unique (guide_id, tour_date);   -- the double-booking rule
alter table guides   alter column name set not null, alter column languages set not null, alter column daily_rate set not null;
alter table bookings alter column guide_id set not null, alter column tourist_id set not null, alter column tour_date set not null;

-- 3. Every new Supabase signup gets a profile (role comes from the signup form)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'role', 'tourist'))
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- users who signed up before the trigger existed
insert into profiles (id, role) select id, 'tourist' from auth.users
where id not in (select id from profiles);

-- 4. Top guides up to 10 sample rows (skips names you already have)
insert into guides (name, languages, daily_rate, photo_url, location, bio)
select v.* from (values
  ('Aline'::varchar, '{English,Kinyarwanda,French}'::text[], 45::numeric, 'https://placehold.co/800x600'::text, 'Kigali'::text, 'City and food guide'::text),
  ('Eric', '{English,French}', 70, 'https://placehold.co/800x600', 'Musanze', 'Volcano hiking guide'),
  ('Clarisse', '{English,Kinyarwanda}', 35, 'https://placehold.co/800x600', 'Huye', 'Heritage and local life'),
  ('Jean de Dieu', '{English,French,Kinyarwanda}', 55, 'https://placehold.co/800x600', 'Rubavu', 'Lake Kivu outings'),
  ('Mireille', '{English,French}', 30, 'https://placehold.co/800x600', 'Kigali', 'Markets and food tours')
) as v(name, languages, daily_rate, photo_url, location, bio)
where (select count(*) from guides) < 10
  and not exists (select 1 from guides g where g.name = v.name);

-- 5. Photo storage (public bucket, signed-in users can upload)
insert into storage.buckets (id, name, public) values ('guide-photos', 'guide-photos', true) on conflict do nothing;
drop policy if exists "public read photos" on storage.objects;
drop policy if exists "signed-in upload photos" on storage.objects;
create policy "public read photos" on storage.objects for select using (bucket_id = 'guide-photos');
create policy "signed-in upload photos" on storage.objects for insert to authenticated with check (bucket_id = 'guide-photos');

-- 6. Sample bookings (10 rows). Needs at least ONE signed-up user first.
insert into bookings (guide_id, tourist_id, tour_date)
select g.id, u.id, current_date + ((g.id * 2 + x.d)::int)
from guides g
cross join (select id from auth.users order by created_at limit 1) u
cross join (values (0), (1)) as x(d)
where g.id in (select id from guides order by id limit 5)
on conflict (guide_id, tour_date) do nothing;
