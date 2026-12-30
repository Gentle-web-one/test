
-- LUMBA AI TECH ADMINISTRATOR SETUP

-- Create the admin profile and grant administrator access.
insert into public.profiles (id, role)
select id, 'admin'
from auth.users
where lower(email) = 'admin@lumbaaitech.com'
on conflict (id)
do update set role = 'admin';

-- Verify administrator permissions.
select
  u.email,
  p.role
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) = 'admin@lumbaaitech.com';
