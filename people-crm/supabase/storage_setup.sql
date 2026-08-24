-- ============================================================
-- Storage setup — chạy trong SQL Editor sau khi đã có schema.sql
-- và rls_policies.sql
-- ============================================================

-- Tạo bucket "photos" (public để lấy URL ảnh trực tiếp, đơn giản
-- cho quy mô cá nhân)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

-- Cho phép đọc/ghi/xoá trong bucket này (tương tự rls_policies.sql,
-- vì app chưa có đăng nhập)
create policy "public read - photos bucket"
on storage.objects for select
using (bucket_id = 'photos');

create policy "allow insert - photos bucket"
on storage.objects for insert
with check (bucket_id = 'photos');

create policy "allow delete - photos bucket"
on storage.objects for delete
using (bucket_id = 'photos');
