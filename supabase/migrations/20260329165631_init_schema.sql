-- =========================================================
-- Job Application Manager - Final PostgreSQL DDL
-- Target: Supabase + PostgreSQL
-- =========================================================

create extension if not exists pgcrypto;
create type application_stage as enum (
  'interested',
  'planned',
  'applied',
  'document_pass',
  'test_or_assignment',
  'first_interview',
  'second_interview',
  'final_interview',
  'offer',
  'rejected',
  'withdrawn'
);
create type result_status as enum (
  'pending',
  'passed',
  'failed',
  'cancelled'
);
create type event_type as enum (
  'deadline',
  'submission',
  'coding_test',
  'assignment',
  'interview',
  'result_expected',
  'custom'
);
create type event_status as enum (
  'scheduled',
  'completed',
  'cancelled'
);
create type asset_type as enum (
  'resume',
  'cover_letter',
  'portfolio',
  'assignment',
  'interview_note',
  'document'
);
create type asset_link_usage_type as enum (
  'submitted',
  'reference',
  'draft',
  'prep'
);
create type source_platform as enum (
  'saramin',
  'jobkorea',
  'wanted',
  'linkedin',
  'company_site',
  'other'
);
create type company_group as enum (
  'large_enterprise',
  'mid_sized',
  'startup',
  'public',
  'foreign_company',
  'other'
);
create type notification_type as enum (
  'deadline_reminder',
  'event_reminder',
  'result_followup',
  'system'
);
create type activity_type as enum (
  'application_created',
  'stage_changed',
  'result_changed',
  'event_created',
  'event_updated',
  'asset_created',
  'asset_linked'
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  target_roles text[] not null default '{}',
  target_industries text[] not null default '{}',
  has_seen_dashboard_guide boolean not null default false,
  default_application_view text not null default 'list'
    check (default_application_view in ('list', 'kanban')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_profiles_email on public.profiles(email);
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  company_name text not null,
  company_group company_group,
  industry text,
  role_name text not null,
  employment_type text,

  source_platform source_platform not null default 'other',
  posting_url text,
  posting_title text,
  posting_summary text,
  location text,
  salary_info text,

  current_stage application_stage not null default 'planned',
  result_status result_status not null default 'pending',

  applied_at date,
  deadline_at timestamptz,
  result_announced_at timestamptz,
  last_activity_at timestamptz,
  ended_at timestamptz,

  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_applications_user_id on public.applications(user_id);
create index idx_applications_current_stage on public.applications(current_stage);
create index idx_applications_result_status on public.applications(result_status);
create index idx_applications_deadline_at on public.applications(deadline_at);
create index idx_applications_company_name on public.applications(company_name);
create index idx_applications_industry on public.applications(industry);
create index idx_applications_ended_at on public.applications(ended_at);
create index idx_applications_user_stage on public.applications(user_id, current_stage);
create index idx_applications_user_updated_at on public.applications(user_id, updated_at desc);
create table public.application_stage_histories (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  previous_stage application_stage,
  next_stage application_stage not null,
  memo text,
  changed_by uuid not null references public.profiles(id) on delete cascade,
  changed_at timestamptz not null default now()
);
create index idx_stage_histories_application_id
  on public.application_stage_histories(application_id);
create index idx_stage_histories_changed_at
  on public.application_stage_histories(changed_at desc);
create table public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,

  type event_type not null,
  stage application_stage,
  title text not null,
  description text,

  start_at timestamptz not null,
  end_at timestamptz,
  all_day boolean not null default false,
  status event_status not null default 'scheduled',

  reminder_offset_days int[] not null default '{3,1,0}',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_schedule_events_user_id on public.schedule_events(user_id);
create index idx_schedule_events_application_id on public.schedule_events(application_id);
create index idx_schedule_events_start_at on public.schedule_events(start_at);
create index idx_schedule_events_status on public.schedule_events(status);
create index idx_schedule_events_user_start_at on public.schedule_events(user_id, start_at);
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  type asset_type not null,
  title text not null,

  content_text text,
  file_url text,
  external_url text,
  version_label text,

  source_asset_id uuid references public.assets(id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_assets_user_id on public.assets(user_id);
create index idx_assets_type on public.assets(type);
create index idx_assets_source_asset_id on public.assets(source_asset_id);
create index idx_assets_user_updated_at on public.assets(user_id, updated_at desc);
create table public.cover_letter_items (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,

  question text not null,
  answer text not null,
  sort_order int not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_cover_letter_items_asset_id
  on public.cover_letter_items(asset_id);
create index idx_cover_letter_items_sort_order
  on public.cover_letter_items(asset_id, sort_order);
create index idx_cover_letter_items_question_fts
  on public.cover_letter_items
  using gin (to_tsvector('simple', coalesce(question, '')));
create index idx_cover_letter_items_answer_fts
  on public.cover_letter_items
  using gin (to_tsvector('simple', coalesce(answer, '')));
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  category text not null,
  created_at timestamptz not null default now(),
  unique(user_id, name, category)
);
create index idx_tags_user_id on public.tags(user_id);
create index idx_tags_category on public.tags(category);
create table public.asset_tag_links (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  unique(asset_id, tag_id)
);
create index idx_asset_tag_links_asset_id on public.asset_tag_links(asset_id);
create index idx_asset_tag_links_tag_id on public.asset_tag_links(tag_id);
create table public.application_asset_links (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  asset_id uuid not null references public.assets(id) on delete cascade,
  usage_type asset_link_usage_type not null default 'reference',
  created_at timestamptz not null default now(),
  unique(application_id, asset_id, usage_type)
);
create index idx_application_asset_links_application_id
  on public.application_asset_links(application_id);
create index idx_application_asset_links_asset_id
  on public.application_asset_links(asset_id);
create table public.posting_parse_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.applications(id) on delete set null,

  source_url text not null,
  parser_name text,
  raw_html_snapshot text,

  parsed_company_name text,
  parsed_role_name text,
  parsed_deadline_at timestamptz,
  parsed_process jsonb,
  parsed_requirements jsonb,
  parsed_preferences jsonb,
  parsed_summary text,

  created_at timestamptz not null default now()
);
create index idx_posting_parse_results_user_id
  on public.posting_parse_results(user_id);
create index idx_posting_parse_results_application_id
  on public.posting_parse_results(application_id);
create index idx_posting_parse_results_created_at
  on public.posting_parse_results(created_at desc);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  type notification_type not null,
  channel text not null default 'in_app'
    check (channel in ('in_app', 'email')),

  title text not null,
  body text,

  related_entity_type text,
  related_entity_id uuid,

  scheduled_for timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,

  created_at timestamptz not null default now()
);
create index idx_notifications_user_id on public.notifications(user_id);
create index idx_notifications_read_at on public.notifications(read_at);
create index idx_notifications_created_at on public.notifications(created_at desc);
create index idx_notifications_scheduled_for on public.notifications(scheduled_for);
create index idx_notifications_delivered_at on public.notifications(delivered_at);
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  application_id uuid references public.applications(id) on delete cascade,
  asset_id uuid references public.assets(id) on delete cascade,
  schedule_event_id uuid references public.schedule_events(id) on delete cascade,

  type activity_type not null,
  title text not null,
  body text,

  created_at timestamptz not null default now()
);
create index idx_activities_user_id on public.activities(user_id);
create index idx_activities_application_id on public.activities(application_id);
create index idx_activities_created_at on public.activities(created_at desc);
create index idx_activities_user_created_at on public.activities(user_id, created_at desc);
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();
create trigger set_applications_updated_at
before update on public.applications
for each row execute function public.set_updated_at();
create trigger set_schedule_events_updated_at
before update on public.schedule_events
for each row execute function public.set_updated_at();
create trigger set_assets_updated_at
before update on public.assets
for each row execute function public.set_updated_at();
create trigger set_cover_letter_items_updated_at
before update on public.cover_letter_items
for each row execute function public.set_updated_at();
alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.application_stage_histories enable row level security;
alter table public.schedule_events enable row level security;
alter table public.assets enable row level security;
alter table public.cover_letter_items enable row level security;
alter table public.tags enable row level security;
alter table public.asset_tag_links enable row level security;
alter table public.application_asset_links enable row level security;
alter table public.posting_parse_results enable row level security;
alter table public.notifications enable row level security;
alter table public.activities enable row level security;
create policy "users can view own profile"
on public.profiles
for select
using (auth.uid() = id);
create policy "users can insert own profile"
on public.profiles
for insert
with check (auth.uid() = id);
create policy "users can update own profile"
on public.profiles
for update
using (auth.uid() = id);
create policy "users can delete own profile"
on public.profiles
for delete
using (auth.uid() = id);
create policy "users can view own applications"
on public.applications
for select
using (auth.uid() = user_id);
create policy "users can insert own applications"
on public.applications
for insert
with check (auth.uid() = user_id);
create policy "users can update own applications"
on public.applications
for update
using (auth.uid() = user_id);
create policy "users can delete own applications"
on public.applications
for delete
using (auth.uid() = user_id);
create policy "users can view own stage histories"
on public.application_stage_histories
for select
using (
  exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
);
create policy "users can insert own stage histories"
on public.application_stage_histories
for insert
with check (
  auth.uid() = changed_by
  and exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
);
create policy "users can update own stage histories"
on public.application_stage_histories
for update
using (
  exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
);
create policy "users can delete own stage histories"
on public.application_stage_histories
for delete
using (
  exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
);
create policy "users can view own schedule events"
on public.schedule_events
for select
using (auth.uid() = user_id);
create policy "users can insert own schedule events"
on public.schedule_events
for insert
with check (auth.uid() = user_id);
create policy "users can update own schedule events"
on public.schedule_events
for update
using (auth.uid() = user_id);
create policy "users can delete own schedule events"
on public.schedule_events
for delete
using (auth.uid() = user_id);
create policy "users can view own assets"
on public.assets
for select
using (auth.uid() = user_id);
create policy "users can insert own assets"
on public.assets
for insert
with check (auth.uid() = user_id);
create policy "users can update own assets"
on public.assets
for update
using (auth.uid() = user_id);
create policy "users can delete own assets"
on public.assets
for delete
using (auth.uid() = user_id);
create policy "users can view own cover letter items"
on public.cover_letter_items
for select
using (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
);
create policy "users can insert own cover letter items"
on public.cover_letter_items
for insert
with check (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
);
create policy "users can update own cover letter items"
on public.cover_letter_items
for update
using (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
);
create policy "users can delete own cover letter items"
on public.cover_letter_items
for delete
using (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
);
create policy "users can view own tags"
on public.tags
for select
using (auth.uid() = user_id);
create policy "users can insert own tags"
on public.tags
for insert
with check (auth.uid() = user_id);
create policy "users can update own tags"
on public.tags
for update
using (auth.uid() = user_id);
create policy "users can delete own tags"
on public.tags
for delete
using (auth.uid() = user_id);
create policy "users can view own asset tag links"
on public.asset_tag_links
for select
using (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
);
create policy "users can insert own asset tag links"
on public.asset_tag_links
for insert
with check (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
  and exists (
    select 1
    from public.tags t
    where t.id = tag_id
      and t.user_id = auth.uid()
  )
);
create policy "users can delete own asset tag links"
on public.asset_tag_links
for delete
using (
  exists (
    select 1
    from public.assets a
    where a.id = asset_id
      and a.user_id = auth.uid()
  )
);
create policy "users can view own application asset links"
on public.application_asset_links
for select
using (
  exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
);
create policy "users can insert own application asset links"
on public.application_asset_links
for insert
with check (
  exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
  and exists (
    select 1
    from public.assets s
    where s.id = asset_id
      and s.user_id = auth.uid()
  )
);
create policy "users can delete own application asset links"
on public.application_asset_links
for delete
using (
  exists (
    select 1
    from public.applications a
    where a.id = application_id
      and a.user_id = auth.uid()
  )
);
create policy "users can view own parse results"
on public.posting_parse_results
for select
using (auth.uid() = user_id);
create policy "users can insert own parse results"
on public.posting_parse_results
for insert
with check (auth.uid() = user_id);
create policy "users can update own parse results"
on public.posting_parse_results
for update
using (auth.uid() = user_id);
create policy "users can delete own parse results"
on public.posting_parse_results
for delete
using (auth.uid() = user_id);
create policy "users can view own notifications"
on public.notifications
for select
using (auth.uid() = user_id);
create policy "users can insert own notifications"
on public.notifications
for insert
with check (auth.uid() = user_id);
create policy "users can update own notifications"
on public.notifications
for update
using (auth.uid() = user_id);
create policy "users can delete own notifications"
on public.notifications
for delete
using (auth.uid() = user_id);
create policy "users can view own activities"
on public.activities
for select
using (auth.uid() = user_id);
create policy "users can insert own activities"
on public.activities
for insert
with check (auth.uid() = user_id);
create policy "users can delete own activities"
on public.activities
for delete
using (auth.uid() = user_id);
create or replace view public.dashboard_overview_view as
select
  a.user_id,
  count(*) filter (
    where a.current_stage not in ('offer', 'rejected', 'withdrawn')
  ) as active_applications,
  (
    select count(*)
    from public.schedule_events e
    where e.user_id = a.user_id
      and e.status = 'scheduled'
      and e.start_at >= date_trunc('week', now())
      and e.start_at < date_trunc('week', now()) + interval '7 days'
  ) as this_week_events_count,
  count(*) filter (
    where a.result_status = 'pending'
      and a.current_stage not in ('offer', 'rejected', 'withdrawn')
      and a.result_announced_at is not null
      and a.result_announced_at < now()
  ) as result_followup_needed_count
from public.applications a
group by a.user_id;
create or replace view public.analytics_overview_view as
select
  a.user_id,
  count(*) as total_applications,
  count(*) filter (
    where a.current_stage in (
      'document_pass',
      'test_or_assignment',
      'first_interview',
      'second_interview',
      'final_interview',
      'offer'
    )
  ) as document_pass_or_beyond_count,
  count(*) filter (
    where a.current_stage in (
      'first_interview',
      'second_interview',
      'final_interview',
      'offer'
    )
  ) as interview_or_beyond_count,
  count(*) filter (where a.current_stage = 'offer') as offer_count,
  avg(
    case
      when a.ended_at is not null and a.applied_at is not null
      then extract(epoch from (a.ended_at - a.applied_at::timestamptz)) / 86400.0
      else null
    end
  ) as avg_process_days
from public.applications a
group by a.user_id;
create or replace view public.application_stage_overview_view as
select
  user_id,
  count(*) filter (where current_stage = 'applied') as applied_count,
  count(*) filter (where current_stage = 'document_pass') as document_pass_count,
  count(*) filter (where current_stage = 'test_or_assignment') as test_or_assignment_count,
  count(*) filter (where current_stage in ('first_interview','second_interview','final_interview')) as interview_count,
  count(*) filter (where current_stage = 'offer') as offer_count,
  count(*) filter (where current_stage = 'rejected') as rejected_count,
  count(*) filter (where current_stage = 'withdrawn') as withdrawn_count
from public.applications
group by user_id;
create or replace view public.monthly_application_trend_view as
select
  user_id,
  date_trunc('month', coalesce(applied_at::timestamptz, created_at)) as month_bucket,
  count(*) as application_count
from public.applications
group by user_id, date_trunc('month', coalesce(applied_at::timestamptz, created_at))
order by user_id, month_bucket;
