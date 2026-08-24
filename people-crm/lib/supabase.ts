import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ---- Types khớp với schema.sql ----
export type Person = {
  id: string;
  name: string;
  nickname: string | null;
  avatar_url: string | null;
  birthday: string | null;
  birthplace: string | null;
  relationship_type: string | null;
  first_met_where: string | null;
  first_met_date: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  interests: string | null;
  closeness: number | null;
  created_at: string;
};

export type Note = {
  id: string;
  person_id: string;
  content: string;
  note_date: string;
  created_at: string;
};

export type Photo = {
  id: string;
  person_id: string;
  url: string;
  caption: string | null;
  taken_at: string | null;
  created_at: string;
};

export type Tag = {
  id: string;
  name: string;
};
