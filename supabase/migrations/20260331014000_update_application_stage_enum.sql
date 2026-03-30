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

update public.activities
set stage = 'planned'
where stage = 'interested';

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

update public.activities
set stage = 'rejected'
where stage = 'withdrawn';

update public.schedule_events
set stage = 'rejected'
where stage = 'withdrawn';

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
  alter column current_stage type public.application_stage
  using current_stage::text::public.application_stage;

alter table public.application_stage_histories
  alter column previous_stage type public.application_stage
  using case
    when previous_stage is null then null
    else previous_stage::text::public.application_stage
  end,
  alter column next_stage type public.application_stage
  using next_stage::text::public.application_stage;

alter table public.activities
  alter column stage type public.application_stage
  using case
    when stage is null then null
    else stage::text::public.application_stage
  end;

alter table public.schedule_events
  alter column stage type public.application_stage
  using case
    when stage is null then null
    else stage::text::public.application_stage
  end;

drop type public.application_stage_old;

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
