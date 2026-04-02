create or replace view public.dashboard_overview_view as
select
  a.user_id,
  count(*) filter (
    where a.current_stage not in ('offer', 'rejected')
      and a.result_status not in ('passed', 'failed', 'cancelled')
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
      and a.result_status not in ('passed', 'failed', 'cancelled')
      and a.updated_at <= now() - interval '3 days'
  ) as result_followup_needed_count
from public.applications a
group by a.user_id;
