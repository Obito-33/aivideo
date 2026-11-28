-- TP VTC database/storage setup. Run once in Supabase SQL Editor.
-- Existing videos and vtc_admins tables are retained.
alter table public.videos add column if not exists file_path text;

alter table public.videos enable row level security;
alter table public.vtc_admins enable row level security;

-- Allow a signed-in admin to verify their own admin record.
drop policy if exists "Admin can read own admin row" on public.vtc_admins;
create policy "Admin can read own admin row"
on public.vtc_admins for select
to authenticated
using (user_id = auth.uid());

-- Public can view gallery records.
drop policy if exists "Public can view videos" on public.videos;
create policy "Public can view videos"
on public.videos for select
to anon, authenticated
using (true);

-- Admin-only insert/update/delete video records.
drop policy if exists "Admin can upload videos" on public.videos;
create policy "Admin can upload videos"
on public.videos for insert
to authenticated
with check (exists (select 1 from public.vtc_admins where user_id = auth.uid()));

drop policy if exists "Admin update videos" on public.videos;
create policy "Admin update videos"
on public.videos for update
to authenticated
using (exists (select 1 from public.vtc_admins where user_id = auth.uid()))
with check (exists (select 1 from public.vtc_admins where user_id = auth.uid()));

drop policy if exists "Admin delete video records" on public.videos;
create policy "Admin delete video records"
on public.videos for delete
to authenticated
using (exists (select 1 from public.vtc_admins where user_id = auth.uid()));

-- Admin-only storage upload/delete for vtc-videos bucket.
drop policy if exists "Admin upload videos storage" on storage.objects;
create policy "Admin upload videos storage"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'vtc-videos'
  and exists (select 1 from public.vtc_admins where user_id = auth.uid())
);

drop policy if exists "Admin delete videos storage" on storage.objects;
create policy "Admin delete videos storage"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'vtc-videos'
  and exists (select 1 from public.vtc_admins where user_id = auth.uid())
);

-- Ensure the new admin UID is registered.
insert into public.vtc_admins (user_id)
values ('f226b4a1-201f-4685-8afe-07fd11df53de')
on conflict do nothing;
