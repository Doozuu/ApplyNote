drop index if exists public.idx_applications_deadline_at;

alter table public.applications
  drop column if exists deadline_at;

alter table public.posting_parse_results
  drop column if exists parsed_deadline_at;
