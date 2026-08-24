"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import InterestsInput from "@/components/InterestsInput";

const relationshipOptions = [
  { value: "family", label: "Family" },
  { value: "friend", label: "Friend" },
  { value: "partner", label: "Partner" },
  { value: "client", label: "Client" },
  { value: "networking", label: "Networking" },
];

export default function EditPersonPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    nickname: "",
    birthday: "",
    birthplace: "",
    relationship_type: "friend",
    first_met_where: "",
    first_met_date: "",
    address: "",
    phone: "",
    email: "",
    interests: "",
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("people").select("*").eq("id", params.id).single();
      if (data) {
        setForm({
          name: data.name ?? "",
          nickname: data.nickname ?? "",
          birthday: data.birthday ?? "",
          birthplace: data.birthplace ?? "",
          relationship_type: data.relationship_type ?? "friend",
          first_met_where: data.first_met_where ?? "",
          first_met_date: data.first_met_date ?? "",
          address: data.address ?? "",
          phone: data.phone ?? "",
          email: data.email ?? "",
          interests: data.interests ?? "",
        });
      }
      setLoading(false);
    })();
  }, [params.id]);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      ...form,
      birthday: form.birthday || null,
      first_met_date: form.first_met_date || null,
    };

    const { error: updateError } = await supabase.from("people").update(payload).eq("id", params.id);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    // Xoá embedding profile cũ, tạo lại nếu còn Interests/Address
    await supabase.from("embeddings").delete().eq("person_id", params.id).eq("source_type", "profile");
    const profileFacts = [
      form.interests.trim() && `interested in: ${form.interests.trim()}`,
      form.address.trim() && `currently lives/stays at: ${form.address.trim()}`,
    ].filter(Boolean);

    if (profileFacts.length > 0) {
      fetch("/api/embed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          person_id: params.id,
          source_type: "profile",
          source_id: params.id,
          content_text: `${form.name} is ${profileFacts.join("; ")}`,
        }),
      }).catch((e) => console.error("embed failed:", e));
    }

    router.push(`/people/${params.id}`);
  }

  if (loading) return <p className="font-mono text-xs text-cyan">// LOADING RECORD...</p>;

  return (
    <main className="max-w-xl mx-auto">
      <p className="font-mono text-[10px] text-cyan uppercase tracking-[0.3em] mb-2">// Edit Record</p>
      <h1 className="font-display font-semibold text-3xl mb-6 text-fog">Update Entry</h1>

      <form onSubmit={handleSubmit} className="hud space-y-5 p-6">
        <Field label="Name *">
          <input value={form.name} onChange={(e) => update("name", e.target.value)} className="input" />
        </Field>

        <Field label="Alias">
          <input value={form.nickname} onChange={(e) => update("nickname", e.target.value)} className="input" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Birthday">
            <input type="date" value={form.birthday} onChange={(e) => update("birthday", e.target.value)} className="input" />
          </Field>
          <Field label="Birthplace">
            <input value={form.birthplace} onChange={(e) => update("birthplace", e.target.value)} className="input" />
          </Field>
        </div>

        <Field label="Relationship">
          <select value={form.relationship_type} onChange={(e) => update("relationship_type", e.target.value)} className="input">
            {relationshipOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="First met — where">
            <input value={form.first_met_where} onChange={(e) => update("first_met_where", e.target.value)} className="input" />
          </Field>
          <Field label="First met — when">
            <input type="date" value={form.first_met_date} onChange={(e) => update("first_met_date", e.target.value)} className="input" />
          </Field>
        </div>

        <Field label="Address">
          <input value={form.address} onChange={(e) => update("address", e.target.value)} className="input" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Phone">
            <input value={form.phone} onChange={(e) => update("phone", e.target.value)} className="input" />
          </Field>
          <Field label="Email">
            <input value={form.email} onChange={(e) => update("email", e.target.value)} className="input" />
          </Field>
        </div>

        <Field label="Interests / habits">
          <InterestsInput value={form.interests} onChange={(v) => update("interests", v)} />
        </Field>

        {error && <p className="font-mono text-xs text-magenta">ERROR: {error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="font-mono text-xs uppercase tracking-widest bg-cyan text-void px-5 py-2.5 hover:bg-fog transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
          <a
            href={`/people/${params.id}`}
            className="font-mono text-xs uppercase tracking-widest text-dim border border-dim/40 px-5 py-2.5 hover:text-fog hover:border-fog transition-colors"
          >
            Cancel
          </a>
        </div>
      </form>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block font-mono text-[10px] uppercase tracking-widest text-dim mb-1.5">{label}</span>
      {children}
    </label>
  );
}
