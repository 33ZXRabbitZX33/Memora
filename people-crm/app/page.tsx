"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Person } from "@/lib/supabase";
import Avatar from "@/components/Avatar";

type PersonWithTags = Person & { tagNames: string[] };

const relationshipLabel: Record<string, string> = {
  family: "FAMILY",
  friend: "FRIEND",
  partner: "PARTNER",
  client: "CLIENT",
  networking: "NETWORK",
};

export default function HomePage() {
  const [people, setPeople] = useState<PersonWithTags[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from("people")
      .select("*, person_tags(tags(name))")
      .order("created_at", { ascending: false });

    const mapped: PersonWithTags[] = (data ?? []).map((p: any) => ({
      ...p,
      tagNames: (p.person_tags ?? []).map((pt: any) => pt.tags?.name).filter(Boolean),
    }));
    setPeople(mapped);

    const tagSet = new Set<string>();
    mapped.forEach((p) => p.tagNames.forEach((t) => tagSet.add(t)));
    setAllTags(Array.from(tagSet).sort());

    setLoading(false);
  }

  const filtered = people.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.nickname ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesTag = !activeTag || p.tagNames.includes(activeTag);
    return matchesSearch && matchesTag;
  });

  return (
    <main>
      <div className="mb-6 space-y-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or alias..."
          className="input"
        />
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTag(null)}
              className={`font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 border transition-colors ${
                activeTag === null
                  ? "bg-cyan text-void border-cyan"
                  : "text-dim border-cyan/25 hover:border-cyan/60"
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 border transition-colors ${
                  activeTag === tag
                    ? "bg-cyan text-void border-cyan"
                    : "text-dim border-cyan/25 hover:border-cyan/60"
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <p className="font-mono text-xs text-cyan">// LOADING ARCHIVE...</p>
      ) : filtered.length === 0 ? (
        <div className="hud text-center py-28 px-6">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" className="mx-auto mb-6 opacity-80">
            <circle cx="28" cy="20" r="8" stroke="#2FE8D6" strokeWidth="1.5" />
            <path d="M12 44c0-8.8 7.2-16 16-16s16 7.2 16 16" stroke="#2FE8D6" strokeWidth="1.5" />
            <circle cx="28" cy="20" r="2" fill="#FF2E88" />
          </svg>
          <p className="font-display font-semibold text-2xl text-fog mb-2">
            {people.length === 0 ? "NO RECORDS FOUND" : "NO MATCHES"}
          </p>
          <p className="font-mono text-[11px] text-dim uppercase tracking-[0.2em] mb-8">
            {people.length === 0
              ? "Initialize the archive with your first entry"
              : "Try a different search or filter"}
          </p>
          {people.length === 0 && (
            <a
              href="/people/new"
              className="inline-block font-mono text-xs uppercase tracking-widest text-cyan border border-cyan/50 px-5 py-2.5 hover:bg-cyan hover:text-void transition-colors"
            >
              + New Entry
            </a>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {filtered.map((p) => (
            <a key={p.id} href={`/people/${p.id}`} className="hud scan block p-5 group">
              <div className="flex items-start gap-3 mb-3">
                <Avatar name={p.name} url={p.avatar_url} size={44} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] text-cyan uppercase tracking-widest">
                      {p.relationship_type ? relationshipLabel[p.relationship_type] ?? p.relationship_type.toUpperCase() : "UNCLASSIFIED"}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan status-dot flex-none" />
                  </div>
                  <h2 className="font-display font-semibold text-xl leading-tight text-fog group-hover:text-cyan transition-colors truncate">
                    {p.name}
                  </h2>
                </div>
              </div>
              {p.nickname && (
                <p className="font-mono text-xs text-dim mb-2">alias: {p.nickname}</p>
              )}
              {p.tagNames.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {p.tagNames.map((t) => (
                    <span key={t} className="font-mono text-[9px] text-cyan/80 border border-cyan/20 px-1.5 py-0.5">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
              {p.first_met_where && (
                <p className="font-body text-sm text-dim border-t border-cyan/10 pt-2 mt-2">
                  First contact: {p.first_met_where}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
