insert into storage.buckets (id, name, public)
values ('assets', 'assets', false)
on conflict (id) do nothing;

create policy "Authenticated users can upload their own asset files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'assets'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Authenticated users can read their own asset files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'assets'
  and owner = auth.uid()
);

create policy "Authenticated users can update their own asset files"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'assets'
  and owner = auth.uid()
)
with check (
  bucket_id = 'assets'
  and owner = auth.uid()
);

create policy "Authenticated users can delete their own asset files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'assets'
  and owner = auth.uid()
);
