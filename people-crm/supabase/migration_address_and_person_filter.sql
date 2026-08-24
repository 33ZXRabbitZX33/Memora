-- ============================================================
-- Thêm field address — chạy 1 lần trong SQL Editor
-- ============================================================

alter table people add column if not exists address text;

-- Cập nhật hàm semantic search: cho phép lọc theo 1 người cụ thể
-- (dùng khi câu hỏi nhắc rõ tên ai đó, giúp AI không bị "lạc" giữa
-- nhiều người khi 1 người có rất nhiều note)
create or replace function match_embeddings(
  query_embedding vector(1024),
  match_count int default 6,
  filter_person_id uuid default null
)
returns table (
  id uuid,
  person_id uuid,
  source_type text,
  content_text text,
  similarity float
)
language sql stable
as $$
  select
    embeddings.id,
    embeddings.person_id,
    embeddings.source_type,
    embeddings.content_text,
    1 - (embeddings.vector <=> query_embedding) as similarity
  from embeddings
  where filter_person_id is null or embeddings.person_id = filter_person_id
  order by embeddings.vector <=> query_embedding
  limit match_count;
$$;

grant execute on function match_embeddings(vector, int, uuid) to anon, authenticated;
