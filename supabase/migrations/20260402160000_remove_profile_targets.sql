alter table public.profiles
  drop column if exists target_roles,
  drop column if exists target_industries;
