-- ============================================================
-- Personal People CRM — Database Schema
-- Chạy toàn bộ file này trong Supabase SQL Editor (1 lần duy nhất)
-- ============================================================

-- Cần cho semantic search (Phần AI Query Assistant, làm sau)
create extension if not exists vector;

-- ------------------------------------------------------------
-- Bảng chính: people
-- ------------------------------------------------------------
create table people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nickname text,
  avatar_url text,
  birthday date,
  birthplace text,
  relationship_type text,        -- 'family' | 'friend' | 'partner' | 'client' | 'networking' | ...
  first_met_where text,
  first_met_date date,
  phone text,
  email text,
  socials jsonb default '{}'::jsonb,   -- vd: {"facebook": "...", "instagram": "..."}
  interests text,
  closeness int,                 -- 1-5, optional, để filter nhanh
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ------------------------------------------------------------
-- Notes theo timeline (nhiều note / người, KHÔNG phải 1 field tĩnh)
-- ------------------------------------------------------------
create table notes (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id) on delete cascade,
  content text not null,
  note_date date default current_date,   -- ngày sự kiện (khác created_at = ngày ghi)
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- Album ảnh / người
-- ------------------------------------------------------------
create table photos (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id) on delete cascade,
  url text not null,
  caption text,
  taken_at date,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- Tags (linh hoạt, tự đặt) — quan hệ nhiều-nhiều với people
-- ------------------------------------------------------------
create table tags (
  id uuid primary key default gen_random_uuid(),
  name text unique not null
);

create table person_tags (
  person_id uuid not null references people(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (person_id, tag_id)
);

-- ------------------------------------------------------------
-- Embeddings — dùng cho AI Query Assistant (làm ở phần sau)
-- ------------------------------------------------------------
create table embeddings (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id) on delete cascade,
  source_type text not null,     -- 'note' | 'photo'
  source_id uuid not null,
  content_text text not null,
  vector vector(1024),           -- khớp dimension của voyage-4-lite
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- Indexes cho search/filter nhanh
-- ------------------------------------------------------------
create index idx_notes_person on notes(person_id);
create index idx_photos_person on photos(person_id);
create index idx_notes_date on notes(note_date);
create index idx_people_name on people using gin (to_tsvector('simple', name));

-- ------------------------------------------------------------
-- Auto-update updated_at trên bảng people
-- ------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_people_updated_at
before update on people
for each row execute function set_updated_at();
