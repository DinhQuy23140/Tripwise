-- Chủ tệp xóa được tệp trong thư mục mang uid của mình.
create policy "trip files are deletable by owner"
on storage.objects for delete
using (
  bucket_id = 'trip-files'
  and auth.jwt() ->> 'role' = 'authenticated'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
);

-- Giới hạn khớp với src/services/storage.ts.
update storage.buckets
set
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
where id = 'trip-files';
