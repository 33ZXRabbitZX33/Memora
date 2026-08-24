"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Person, Note, Photo } from "@/lib/supabase";
import Avatar from "@/components/Avatar";
import PhotoThumb from "@/components/PhotoThumb";
import PhotoLightbox from "@/components/PhotoLightbox";

export default function PersonDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [person, setPerson] = useState<Person | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [tags, setTags] = useState<{ id: string; name: string }[]>([]);
  const [newNote, setNewNote] = useState("");
  const [noteDate, setNoteDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newTag, setNewTag] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [visibleMonths, setVisibleMonths] = useState(2);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const PHOTO_PREVIEW_COUNT = 8;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    load();
  }, [params.id]);

  async function load() {
    setLoading(true);
    const [{ data: personData }, { data: notesData }, { data: photosData }, { data: tagData }] =
      await Promise.all([
        supabase.from("people").select("*").eq("id", params.id).single(),
        supabase.from("notes").select("*").eq("person_id", params.id).order("note_date", { ascending: false }),
        supabase.from("photos").select("*").eq("person_id", params.id).order("created_at", { ascending: false }),
        supabase.from("person_tags").select("tags(id, name)").eq("person_id", params.id),
      ]);
    setPerson(personData);
    setNotes(notesData ?? []);
    setPhotos(photosData ?? []);
    setTags(((tagData ?? []) as any[]).map((t) => t.tags).filter(Boolean));
    setLoading(false);
  }

  async function addNote() {
    if (!newNote.trim()) return;
    setSavingNote(true);
    const { data, error } = await supabase
      .from("notes")
      .insert({ person_id: params.id, content: newNote.trim(), note_date: noteDate })
      .select()
      .single();
    setSavingNote(false);
    if (!error && data) {
      setNewNote("");
      setNoteDate(new Date().toISOString().slice(0, 10));
      load();
      // Tạo embedding trong nền để AI Assistant tìm được note này sau này
      fetch("/api/embed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          person_id: params.id,
          source_type: "note",
          source_id: data.id,
          content_text: `${person?.name ?? ""} (${data.note_date}): ${data.content}`,
        }),
      }).catch((e) => console.error("embed failed:", e));
    }
  }

  async function deleteNote(id: string) {
    await supabase.from("notes").delete().eq("id", id);
    load();
  }

  async function addTag() {
    const name = newTag.trim().toLowerCase();
    if (!name) return;
    setNewTag("");

    let tagId: string;
    const { data: existing } = await supabase.from("tags").select("id").eq("name", name).maybeSingle();
    if (existing) {
      tagId = existing.id;
    } else {
      const { data: created, error } = await supabase.from("tags").insert({ name }).select().single();
      if (error || !created) return;
      tagId = created.id;
    }

    await supabase.from("person_tags").insert({ person_id: params.id, tag_id: tagId });
    load();
  }

  async function removeTag(tagId: string) {
    await supabase.from("person_tags").delete().eq("person_id", params.id).eq("tag_id", tagId);
    load();
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);

    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop();
      const path = `${params.id}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("photos").upload(path, file);
      if (uploadErr) {
        setUploadError(uploadErr.message);
        continue;
      }
      const { data: publicUrlData } = supabase.storage.from("photos").getPublicUrl(path);
      await supabase.from("photos").insert({ person_id: params.id, url: publicUrlData.publicUrl });
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    load();
  }

  async function handleAvatarFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setUploadError(null);

    const ext = file.name.split(".").pop();
    const path = `${params.id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadErr } = await supabase.storage.from("photos").upload(path, file);
    if (uploadErr) {
      setUploadError(uploadErr.message);
      setUploadingAvatar(false);
      return;
    }
    const { data: publicUrlData } = supabase.storage.from("photos").getPublicUrl(path);
    await supabase.from("photos").insert({ person_id: params.id, url: publicUrlData.publicUrl });
    await supabase.from("people").update({ avatar_url: publicUrlData.publicUrl }).eq("id", params.id);

    setUploadingAvatar(false);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    load();
  }

  async function setAsAvatar(photo: Photo) {
    await supabase.from("people").update({ avatar_url: photo.url }).eq("id", params.id);
    load();
  }

  async function deletePhoto(photo: Photo) {
    await supabase.from("photos").delete().eq("id", photo.id);
    if (lightboxIndex !== null) setLightboxIndex(null);
    load();
  }

  async function deletePerson() {
    if (!confirm(`Permanently delete "${person?.name}" and all associated records? This cannot be undone.`)) return;
    setDeleting(true);
    await supabase.from("people").delete().eq("id", params.id);
    router.push("/");
  }

  if (loading) return <p className="font-mono text-xs text-cyan">// LOADING RECORD...</p>;
  if (!person) return <p className="font-mono text-xs text-magenta">ERROR 404 — RECORD NOT FOUND</p>;

  return (
    <main className="max-w-2xl mx-auto space-y-8">
      <div className="hud p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[10px] text-cyan uppercase tracking-widest">
            {person.relationship_type?.toUpperCase() || "UNCLASSIFIED"}
          </span>
          <div className="flex items-center gap-3">
            <a href={`/people/${params.id}/edit`} className="font-mono text-[10px] text-dim hover:text-cyan uppercase tracking-widest transition-colors">
              Edit
            </a>
            <button onClick={deletePerson} disabled={deleting} className="font-mono text-[10px] text-dim hover:text-magenta uppercase tracking-widest transition-colors disabled:opacity-50">
              {deleting ? "..." : "Delete"}
            </button>
            <span className="w-1.5 h-1.5 rounded-full bg-cyan status-dot" />
          </div>
        </div>
        <div className="flex items-center gap-5">
          <Avatar
            name={person.name}
            url={person.avatar_url}
            size={88}
            editable
            uploading={uploadingAvatar}
            onEdit={() => avatarInputRef.current?.click()}
          />
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarFileSelect}
          />
          <div>
            <h1 className="font-display font-semibold text-4xl mb-1 text-fog">{person.name}</h1>
            {person.nickname && <p className="font-mono text-sm text-dim">alias: {person.nickname}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-3 mt-4 font-body text-sm text-fog/90">
          {person.birthday && <Info label="Birthday" value={person.birthday} />}
          {person.birthplace && <Info label="Birthplace" value={person.birthplace} />}
          {person.first_met_where && <Info label="First contact" value={person.first_met_where} />}
          {person.first_met_date && <Info label="Contact date" value={person.first_met_date} />}
          {person.address && <Info label="Address" value={person.address} />}
          {person.phone && <Info label="Phone" value={person.phone} />}
          {person.email && <Info label="Email" value={person.email} />}
        </div>

        {person.interests && (
          <div className="mt-4 pt-4 border-t border-cyan/15">
            <p className="font-mono text-[10px] uppercase tracking-widest text-dim mb-1">Interests</p>
            <p className="font-body text-sm text-fog/90">{person.interests}</p>
          </div>
        )}

        {/* Tags */}
        <div className="mt-4 pt-4 border-t border-cyan/15">
          <p className="font-mono text-[10px] uppercase tracking-widest text-dim mb-2">Tags</p>
          <div className="flex flex-wrap items-center gap-2">
            {tags.map((t) => (
              <span key={t.id} className="font-mono text-[10px] text-cyan border border-cyan/30 px-2 py-1 flex items-center gap-1.5">
                #{t.name}
                <button onClick={() => removeTag(t.id)} className="text-dim hover:text-magenta">×</button>
              </span>
            ))}
            <input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTag()}
              placeholder="+ add tag"
              className="bg-transparent border border-dashed border-cyan/30 font-mono text-[10px] text-fog px-2 py-1 w-24 focus:outline-none focus:border-cyan"
            />
          </div>
        </div>
      </div>

      {/* Photo Album */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <p className="font-mono text-[10px] text-cyan uppercase tracking-[0.3em]">// Photo Album ({photos.length})</p>
          <div className="flex items-center gap-3">
            {photos.length > 0 && (
              <a
                href={`/people/${params.id}/photos`}
                className="font-mono text-[10px] uppercase tracking-widest text-dim hover:text-cyan transition-colors"
              >
                View full album →
              </a>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="font-mono text-[10px] uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-1 hover:bg-cyan hover:text-void transition-colors disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "+ Upload"}
            </button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileSelect} />
        </div>

        {uploadError && <p className="font-mono text-xs text-magenta mb-3">ERROR: {uploadError}</p>}

        {photos.length === 0 ? (
          <p className="font-mono text-xs text-dim">// No images archived yet.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {photos.slice(0, PHOTO_PREVIEW_COUNT).map((photo, i) => (
                <PhotoThumb
                  key={photo.id}
                  photo={photo}
                  isAvatar={photo.url === person.avatar_url}
                  onOpen={() => setLightboxIndex(i)}
                  onSetAvatar={() => setAsAvatar(photo)}
                  onDelete={() => deletePhoto(photo)}
                />
              ))}
            </div>
            {photos.length > PHOTO_PREVIEW_COUNT && (
              <a
                href={`/people/${params.id}/photos`}
                className="mt-3 inline-block font-mono text-[10px] uppercase tracking-widest text-dim hover:text-cyan border border-dim/30 hover:border-cyan/50 px-3 py-1.5 transition-colors"
              >
                + {photos.length - PHOTO_PREVIEW_COUNT} more in full album →
              </a>
            )}
          </>
        )}
      </section>

      {/* Activity Log */}
      <section>
        <p className="font-mono text-[10px] text-cyan uppercase tracking-[0.3em] mb-3">// Activity Log</p>

        <div className="flex gap-2 mb-6">
          <input
            type="date"
            value={noteDate}
            onChange={(e) => setNoteDate(e.target.value)}
            className="input"
            style={{ width: "150px", flexShrink: 0 }}
            title="Event date — change if logging something in the past or future"
          />
          <input
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addNote()}
            placeholder="Log a new entry..."
            className="input"
            style={{ flex: "1 1 0%", minWidth: 0, width: "auto" }}
          />
          <button
            onClick={addNote}
            disabled={savingNote}
            className="font-mono text-xs uppercase tracking-widest bg-cyan text-void px-4 hover:bg-fog transition-colors disabled:opacity-50"
          >
            Log
          </button>
        </div>

        {notes.length === 0 ? (
          <p className="font-mono text-xs text-dim">// No entries logged yet.</p>
        ) : (
          (() => {
            // Gom note theo tháng (giữ nguyên thứ tự mới → cũ đã sort từ query)
            const groups: { key: string; label: string; items: Note[] }[] = [];
            for (const n of notes) {
              const d = new Date(n.note_date);
              const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
              const label = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
              let group = groups.find((g) => g.key === key);
              if (!group) {
                group = { key, label, items: [] };
                groups.push(group);
              }
              group.items.push(n);
            }

            const shown = groups.slice(0, visibleMonths);
            const remaining = groups.length - shown.length;

            return (
              <div className="space-y-8">
                {shown.map((group) => (
                  <div key={group.key}>
                    <p className="font-mono text-[10px] text-dim uppercase tracking-widest mb-3">
                      {group.label} · {group.items.length} {group.items.length === 1 ? "entry" : "entries"}
                    </p>
                    <ol className="space-y-4 border-l border-cyan/25 pl-5">
                      {group.items.map((n) => (
                        <li key={n.id} className="relative group">
                          <span className="absolute -left-[25px] top-1.5 w-2 h-2 bg-cyan rounded-full shadow-[0_0_8px_rgba(47,232,214,0.6)]" />
                          <div className="flex items-start justify-between">
                            <p className="font-mono text-[10px] uppercase tracking-widest text-dim mb-1">
                              {n.note_date}
                            </p>
                            <button
                              onClick={() => deleteNote(n.id)}
                              className="font-mono text-[10px] text-dim hover:text-magenta opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              delete
                            </button>
                          </div>
                          <p className="font-body text-sm text-fog/90">{n.content}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}

                {remaining > 0 && (
                  <button
                    onClick={() => setVisibleMonths((v) => v + 3)}
                    className="font-mono text-[10px] uppercase tracking-widest text-dim hover:text-cyan border border-dim/30 hover:border-cyan/50 px-3 py-1.5 transition-colors"
                  >
                    + Show {remaining} older month{remaining > 1 ? "s" : ""}
                  </button>
                )}
              </div>
            );
          })()
        )}
      </section>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={photos.slice(0, PHOTO_PREVIEW_COUNT)}
          index={lightboxIndex}
          avatarUrl={person.avatar_url}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
          onSetAvatar={setAsAvatar}
          onDelete={deletePhoto}
        />
      )}
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="font-mono text-[10px] uppercase tracking-widest text-dim block">{label}</span>
      <span>{value}</span>
    </div>
  );
}
