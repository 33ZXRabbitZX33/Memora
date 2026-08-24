-- ============================================================
-- RLS Policies — chạy SAU khi đã enable RLS ở bước trước
-- Vì app hiện chưa có đăng nhập (chỉ 1 mình bạn dùng), tạm thời
-- cho phép mọi thao tác qua anon key. Sẽ thắt chặt lại khi thêm
-- tính năng đăng nhập ở các phần sau.
-- ============================================================

alter table people enable row level security;
alter table notes enable row level security;
alter table photos enable row level security;
alter table tags enable row level security;
alter table person_tags enable row level security;
alter table embeddings enable row level security;

create policy "allow all - people" on people for all using (true) with check (true);
create policy "allow all - notes" on notes for all using (true) with check (true);
create policy "allow all - photos" on photos for all using (true) with check (true);
create policy "allow all - tags" on tags for all using (true) with check (true);
create policy "allow all - person_tags" on person_tags for all using (true) with check (true);
create policy "allow all - embeddings" on embeddings for all using (true) with check (true);
