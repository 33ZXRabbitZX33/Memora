"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Person, Photo } from "@/lib/supabase";
import PhotoThumb from "@/components/PhotoThumb";
import PhotoLightbox from "@/components/PhotoLightbox";

export default function PhotosPage({ params }: { params: { id: string } }) {
  const [person, setPerson] = useState<Person | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deletingSelected, setDeletingSelected] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    load();
  }, [params.id]);

  async function load() {
    setLoading(true);
    const [{ data: personData }, { data: photosData }] = await Promise.all([
      supabase.from("people").select("*").eq("id", params.id).single(),
      supabase.from("photos").select("*").eq("person_id", params.id).order("created_at", { ascending: false }),
    ]);
    setPerson(personData);
    setPhotos(photosData ?? []);
    setLoading(false);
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

  async function setAsAvatar(photo: Photo) {
    await supabase.from("people").update({ avatar_url: photo.url }).eq("id", params.id);
    load();
  }

  async function deletePhoto(photo: Photo) {
    await supabase.from("photos").delete().eq("id", photo.id);
    if (lightboxIndex !== null) setLightboxIndex(null);
    load();
  }

  function toggleSelectMode() {
    setSelectMode((v) => !v);
    setSelectedIds(new Set());
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function deleteSelected() {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} selected photo${selectedIds.size > 1 ? "s" : ""}? This cannot be undone.`))
      return;

    setDeletingSelected(true);
    const ids = Array.from(selectedIds);
    await supabase.from("photos").delete().in("id", ids);

    const deletedUrls = new Set(photos.filter((p) => ids.includes(p.id)).map((p) => p.url));
    if (person?.avatar_url && deletedUrls.has(person.avatar_url)) {
      await supabase.from("people").update({ avatar_url: null }).eq("id", params.id);
    }

    setDeletingSelected(false);
    setSelectMode(false);
    setSelectedIds(new Set());
    load();
  }

  if (loading) return <p className="font-mono text-xs text-cyan">// LOADING ARCHIVE...</p>;
  if (!person) return <p className="font-mono text-xs text-magenta">ERROR 404 — RECORD NOT FOUND</p>;

  return (
    <main className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <div>
          <a
            href={`/people/${params.id}`}
            className="font-mono text-[10px] text-dim hover:text-cyan uppercase tracking-widest transition-colors"
          >
            ← Back to {person.name}
          </a>
          <p className="font-mono text-[10px] text-cyan uppercase tracking-[0.3em] mt-2">
            // Full Album
          </p>
          <h1 className="font-display font-semibold text-3xl text-fog">
            {person.name} — {photos.length} {photos.length === 1 ? "photo" : "photos"}
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-none">
          {photos.length > 0 && (
            <button
              onClick={toggleSelectMode}
              className={`font-mono text-[10px] uppercase tracking-widest px-3 py-2 border transition-colors ${
                selectMode
                  ? "text-fog border-fog/40 hover:border-fog/70"
                  : "text-dim border-dim/30 hover:border-cyan/60 hover:text-cyan"
              }`}
            >
              {selectMode ? "Cancel" : "Select"}
            </button>
          )}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="font-mono text-[10px] uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-2 hover:bg-cyan hover:text-void transition-colors disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "+ Upload"}
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileSelect} />
      </div>

      {uploadError && <p className="font-mono text-xs text-magenta mb-3">ERROR: {uploadError}</p>}

      {selectMode && (
        <div className="hud flex items-center justify-between px-4 py-2.5 mb-4">
          <span className="font-mono text-[10px] uppercase tracking-widest text-dim">
            {selectedIds.size === 0
              ? "// Tap photos to select"
              : `${selectedIds.size} photo${selectedIds.size > 1 ? "s" : ""} selected`}
          </span>
          <button
            onClick={deleteSelected}
            disabled={selectedIds.size === 0 || deletingSelected}
            className="font-mono text-[10px] uppercase tracking-widest text-magenta border border-magenta/50 px-3 py-1.5 hover:bg-magenta hover:text-void transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-magenta"
          >
            {deletingSelected ? "Deleting..." : "Delete Selected"}
          </button>
        </div>
      )}

      <div className="h-px bg-gradient-to-r from-cyan/40 via-cyan/10 to-transparent my-6" />

      {photos.length === 0 ? (
        <div className="hud text-center py-20 px-6">
          <p className="font-mono text-xs text-dim">// No images archived yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {photos.map((photo, i) => (
            <PhotoThumb
              key={photo.id}
              photo={photo}
              isAvatar={photo.url === person.avatar_url}
              onOpen={() => setLightboxIndex(i)}
              onSetAvatar={() => setAsAvatar(photo)}
              onDelete={() => deletePhoto(photo)}
              selectMode={selectMode}
              selected={selectedIds.has(photo.id)}
              onToggleSelect={() => toggleSelected(photo.id)}
            />
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={photos}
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
