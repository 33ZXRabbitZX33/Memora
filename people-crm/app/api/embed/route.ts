import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { embedText } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const { person_id, source_type, source_id, content_text } = await req.json();

    if (!person_id || !source_type || !source_id || !content_text) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const vector = await embedText(content_text);

    const { error } = await supabase.from("embeddings").insert({
      person_id,
      source_type,
      source_id,
      content_text,
      vector,
    });

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("embed error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
