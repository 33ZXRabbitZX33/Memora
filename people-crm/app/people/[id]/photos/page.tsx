"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Person, Photo } from "@/lib/supabase";

export default function PhotosPage({ params }: { params: { id: string } }) {
  const [person, setPerson] = useState<Person | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<Photo | null>(null);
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
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="font-mono text-[10px] uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-2 hover:bg-cyan hover:text-void transition-colors disabled:opacity-50 flex-none"
        >
          {uploading ? "Uploading..." : "+ Upload"}
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileSelect} />
      </div>

      {uploadError && <p className="font-mono text-xs text-magenta mb-3">ERROR: {uploadError}</p>}

      <div className="h-px bg-gradient-to-r from-cyan/40 via-cyan/10 to-transparent my-6" />

      {photos.length === 0 ? (
        <div className="hud text-center py-20 px-6">
          <p className="font-mono text-xs text-dim">// No images archived yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="hud group relative aspect-square overflow-hidden cursor-zoom-in"
              onClick={() => setLightboxPhoto(photo)}
            >
              <img src={photo.url} alt={photo.caption ?? ""} className="w-full h-full object-cover" />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setAsAvatar(photo);
                }}
                className="absolute top-1 left-1 w-6 h-6 flex items-center justify-center bg-void/80 text-cyan font-mono text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                title="Set as profile photo"
              >
                ◎
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deletePhoto(photo);
                }}
                className="absolute top-1 right-1 w-6 h-6 flex items-center justify-center bg-void/80 text-magenta font-mono text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                title="Delete"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-void/95 flex items-center justify-center p-6 cursor-zoom-out"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            onClick={() => setLightboxPhoto(null)}
            className="absolute top-5 right-5 font-mono text-xs uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-1.5 hover:bg-cyan hover:text-void transition-colors"
          >
            × Close
          </button>
          <img
            src={lightboxPhoto.url}
            alt={lightboxPhoto.caption ?? ""}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </main>
  );
}
