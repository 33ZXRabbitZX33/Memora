-- ============================================================
-- RAG function — chạy sau khi đã có schema.sql, rls_policies.sql,
-- storage_setup.sql
-- ============================================================

-- Hàm tìm các note/ảnh có nội dung gần nghĩa nhất với câu hỏi
create or replace function match_embeddings(
  query_embedding vector(1024),
  match_count int default 6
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
  order by embeddings.vector <=> query_embedding
  limit match_count;
$$;

-- Cho phép gọi hàm này qua API (publishable key)
grant execute on function match_embeddings(vector, int) to anon, authenticated;
