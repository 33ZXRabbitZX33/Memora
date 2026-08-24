import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { embedText, askClaude } from "@/lib/ai";

// Nhận diện các dạng ngày phổ biến trong câu hỏi: YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY
function extractDate(question: string): string | null {
  const iso = question.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const dmy = question.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const { question } = await req.json();
    if (!question?.trim()) {
      return NextResponse.json({ error: "Empty question" }, { status: 400 });
    }

    const date = extractDate(question);

    // ---- TẦNG 1: câu hỏi có cấu trúc rõ (có ngày) — query thẳng DB ----
    if (date) {
      const [{ data: notesOnDate }, { data: metOnDate }] = await Promise.all([
        supabase.from("notes").select("content, note_date, people(name)").eq("note_date", date),
        supabase.from("people").select("name, first_met_where").eq("first_met_date", date),
      ]);

      const lines: string[] = [];
      (notesOnDate ?? []).forEach((n: any) => {
        lines.push(`${n.people?.name ?? "Unknown"}: ${n.content}`);
      });
      (metOnDate ?? []).forEach((p: any) => {
        lines.push(`First met ${p.name}${p.first_met_where ? ` at ${p.first_met_where}` : ""}`);
      });

      if (lines.length === 0) {
        return NextResponse.json({
          answer: `No records found for ${date}.`,
          mode: "structured",
        });
      }

      return NextResponse.json({
        answer: `On ${date}:\n${lines.map((l) => `• ${l}`).join("\n")}`,
        mode: "structured",
      });
    }

    // ---- TẦNG 2: câu hỏi mờ theo nghĩa — semantic search + Claude ----
    const queryVector = await embedText(question);

    // Nếu câu hỏi nhắc rõ tên 1 người cụ thể, ưu tiên lọc trong phạm vi
    // người đó trước — tránh bị "lạc" giữa nhiều người khi 1 người có
    // rất nhiều note
    const { data: allPeople } = await supabase.from("people").select("id, name, nickname");
    const lowerQ = question.toLowerCase();
    const matchedPeople = (allPeople ?? []).filter(
      (p) =>
        lowerQ.includes(p.name.toLowerCase()) ||
        (p.nickname && lowerQ.includes(p.nickname.toLowerCase()))
    );
    const filterPersonId = matchedPeople.length === 1 ? matchedPeople[0].id : null;

    const { data: matches, error: matchError } = await supabase.rpc("match_embeddings", {
      query_embedding: queryVector,
      match_count: filterPersonId ? 15 : 6,
      filter_person_id: filterPersonId,
    });

    if (matchError) throw matchError;

    if (!matches || matches.length === 0) {
      return NextResponse.json({
        answer: "I couldn't find anything relevant in the archive yet. Try logging more notes first.",
        mode: "semantic",
      });
    }

    // Lấy tên người tương ứng với mỗi kết quả
    const personIds = [...new Set(matches.map((m: any) => m.person_id))];
    const { data: people } = await supabase.from("people").select("id, name").in("id", personIds);
    const nameMap = new Map((people ?? []).map((p) => [p.id, p.name]));

    const context = matches
      .map((m: any) => `- ${nameMap.get(m.person_id) ?? "Unknown"}: ${m.content_text}`)
      .join("\n");

    const answer = await askClaude(
      "You are a personal memory assistant. Answer the user's question using ONLY the context below, which comes from their personal notes about people they know. Be concise and natural, like a helpful assistant recalling a memory. If the context doesn't clearly answer the question, say so honestly. Respond in plain text only — no markdown, no asterisks, no bullet formatting.\n\nContext:\n" +
        context,
      question
    );

    return NextResponse.json({ answer, mode: "semantic" });
  } catch (err: any) {
    console.error("ask error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
