-- Bucket ảnh điểm đến là công khai. Vé và giấy tờ nằm trong bucket riêng.
insert into storage.buckets (id, name, public)
values
  ('destination-images', 'destination-images', true),
  ('trip-files', 'trip-files', false)
on conflict (id) do nothing;

-- Người dùng chỉ ghi vào thư mục mang uid của mình.
create policy "trip files are readable by owner"
on storage.objects for select
using (
  bucket_id = 'trip-files'
  and auth.jwt() ->> 'role' = 'authenticated'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
);

create policy "trip files are writable by owner"
on storage.objects for insert
with check (
  bucket_id = 'trip-files'
  and auth.jwt() ->> 'role' = 'authenticated'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
);

create policy "destination images are public"
on storage.objects for select
using (bucket_id = 'destination-images');
