
-- LUMBA AI TECH DATABASE
-- Run this complete file in Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user'
  check (role in ('user','admin'))
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  category text not null,
  video_url text not null,
  storage_path text,
  thumbnail_url text,
  views bigint not null default 0,
  downloads bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key default 1 check(id=1),
  whatsapp_number text default '',
  contact_email text default '',
  other_contact text default ''
);

insert into public.site_settings(id)
values(1)
on conflict(id) do nothing;

create or replace function public.is_lumba_admin()
returns boolean
language sql
stable
security definer
set search_path=public
as $$
  select exists(
    select 1
    from public.profiles
    where id=auth.uid() and role='admin'
  );
$$;

create or replace function public.increment_video_metric(
  video_id uuid,
  metric text
)
returns void
language plpgsql
security definer
set search_path=public
as $$
begin
  if metric='views' then
    update public.videos
    set views=views+1
    where id=video_id;

  elsif metric='downloads' then
    update public.videos
    set downloads=downloads+1
    where id=video_id;

  else
    raise exception 'Invalid metric';
  end if;
end;
$$;

revoke all on function
public.increment_video_metric(uuid,text) from public;

grant execute on function
public.increment_video_metric(uuid,text)
to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.announcements enable row level security;
alter table public.site_settings enable row level security;

create policy "Users read own profile"
on public.profiles
for select to authenticated
using (id=auth.uid());

create policy "Admins manage profiles"
on public.profiles
for all to authenticated
using (public.is_lumba_admin())
with check (public.is_lumba_admin());

create policy "Public read videos"
on public.videos
for select to anon,authenticated
using (true);

create policy "Admins insert videos"
on public.videos
for insert to authenticated
with check (public.is_lumba_admin());

create policy "Admins update videos"
on public.videos
for update to authenticated
using (public.is_lumba_admin())
with check (public.is_lumba_admin());

create policy "Admins delete videos"
on public.videos
for delete to authenticated
using (public.is_lumba_admin());

create policy "Public read active announcements"
on public.announcements
for select to anon,authenticated
using (active=true or public.is_lumba_admin());

create policy "Admins manage announcements"
on public.announcements
for all to authenticated
using (public.is_lumba_admin())
with check (public.is_lumba_admin());

create policy "Public read site settings"
on public.site_settings
for select to anon,authenticated
using (true);

create policy "Admins manage site settings"
on public.site_settings
for all to authenticated
using (public.is_lumba_admin())
with check (public.is_lumba_admin());

insert into storage.buckets(
  id,name,public,file_size_limit,allowed_mime_types
)
values (
  'lumba-videos',
  'lumba-videos',
  true,
  2147483648,
  array[
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-m4v'
  ]
)
on conflict(id) do nothing;

insert into storage.buckets(
  id,name,public,file_size_limit,allowed_mime_types
)
values (
  'lumba-thumbnails',
  'lumba-thumbnails',
  true,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict(id) do nothing;

create policy "Public read Lumba media"
on storage.objects
for select to anon,authenticated
using (
  bucket_id in ('lumba-videos','lumba-thumbnails')
);

create policy "Admins upload Lumba media"
on storage.objects
for insert to authenticated
with check (
  bucket_id in ('lumba-videos','lumba-thumbnails')
  and public.is_lumba_admin()
);

create policy "Admins delete Lumba media"
on storage.objects
for delete to authenticated
using (
  bucket_id in ('lumba-videos','lumba-thumbnails')
  and public.is_lumba_admin()
);

-- Table and storage privileges.
grant usage on schema public to anon, authenticated;

grant select on public.videos to anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant select on public.site_settings to anon, authenticated;

grant select,insert,update,delete
on public.profiles to authenticated;

grant insert,update,delete
on public.videos to authenticated;

grant insert,update,delete
on public.announcements to authenticated;

grant insert,update,delete
on public.site_settings to authenticated;

grant usage on schema storage to anon, authenticated;
grant select on storage.objects to anon, authenticated;
grant insert,delete on storage.objects to authenticated;
