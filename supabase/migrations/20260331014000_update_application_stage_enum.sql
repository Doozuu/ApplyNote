begin;

update public.applications
set current_stage = 'planned'
where current_stage = 'interested';

update public.application_stage_histories
set previous_stage = 'planned'
where previous_stage = 'interested';

update public.application_stage_histories
set next_stage = 'planned'
where next_stage = 'interested';

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'activities'
      and column_name = 'stage'
  ) then
    update public.activities
    set stage = 'planned'
    where stage = 'interested';
  end if;
end
$$;

update public.schedule_events
set stage = 'planned'
where stage = 'interested';

update public.applications
set current_stage = 'rejected'
where current_stage = 'withdrawn';

update public.application_stage_histories
set previous_stage = 'rejected'
where previous_stage = 'withdrawn';

update public.application_stage_histories
set next_stage = 'rejected'
where next_stage = 'withdrawn';

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'activities'
      and column_name = 'stage'
  ) then
    update public.activities
    set stage = 'rejected'
    where stage = 'withdrawn';
  end if;
end
$$;

update public.schedule_events
set stage = 'rejected'
where stage = 'withdrawn';

drop view if exists public.dashboard_overview_view;
drop view if exists public.analytics_overview_view;
drop view if exists public.application_stage_overview_view;

alter type public.application_stage rename to application_stage_old;

create type public.application_stage as enum (
  'planned',
  'applied',
  'document_pass',
  'aptitude_test',
  'test_or_assignment',
  'first_interview',
  'second_interview',
  'final_interview',
  'offer',
  'rejected'
);

alter table public.applications
  alter column current_stage drop default;

alter table public.applications
  alter column current_stage type public.application_stage
  using current_stage::text::public.application_stage;

alter table public.applications
  alter column current_stage set default 'planned'::public.application_stage;

alter table public.application_stage_histories
  alter column previous_stage type public.application_stage
  using case
    when previous_stage is null then null
    else previous_stage::text::public.application_stage
  end,
  alter column next_stage type public.application_stage
  using next_stage::text::public.application_stage;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'activities'
      and column_name = 'stage'
  ) then
    execute $sql$
      alter table public.activities
        alter column stage type public.application_stage
        using case
          when stage is null then null
          else stage::text::public.application_stage
        end
    $sql$;
  end if;
end
$$;

alter table public.schedule_events
  alter column stage type public.application_stage
  using case
    when stage is null then null
    else stage::text::public.application_stage
  end;

drop type public.application_stage_old;

create or replace view public.dashboard_overview_view as
select
  a.user_id,
  count(*) filter (
    where a.current_stage not in ('offer', 'rejected')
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
      and a.current_stage not in ('offer', 'rejected')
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
      'aptitude_test',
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
  count(*) filter (where current_stage = 'aptitude_test') as aptitude_test_count,
  count(*) filter (where current_stage = 'test_or_assignment') as test_or_assignment_count,
  count(*) filter (
    where current_stage in ('first_interview', 'second_interview', 'final_interview')
  ) as interview_count,
  count(*) filter (where current_stage = 'offer') as offer_count,
  count(*) filter (where current_stage = 'rejected') as rejected_count
from public.applications
group by user_id;

commit;
