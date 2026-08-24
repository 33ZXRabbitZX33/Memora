"use client";

import { useEffect } from "react";
import type { Photo } from "@/lib/supabase";

export default function PhotoLightbox({
  photos,
  index,
  avatarUrl,
  onClose,
  onNavigate,
  onSetAvatar,
  onDelete,
}: {
  photos: Photo[];
  index: number;
  avatarUrl?: string | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
  onSetAvatar: (photo: Photo) => void;
  onDelete: (photo: Photo) => void;
}) {
  const photo = photos[index];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNavigate((index + 1) % photos.length);
      if (e.key === "ArrowLeft") onNavigate((index - 1 + photos.length) % photos.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, photos.length, onClose, onNavigate]);

  if (!photo) return null;
  const isAvatar = photo.url === avatarUrl;

  return (
    <div
      className="fixed inset-0 z-50 bg-void/95 flex items-center justify-center p-6 cursor-zoom-out"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-5 right-5 font-mono text-xs uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-1.5 hover:bg-cyan hover:text-void transition-colors"
      >
        × Close
      </button>

      {photos.length > 1 && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((index - 1 + photos.length) % photos.length);
            }}
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-cyan text-xl border border-cyan/40 hover:bg-cyan hover:text-void transition-colors"
            title="Previous"
          >
            ‹
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((index + 1) % photos.length);
            }}
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-cyan text-xl border border-cyan/40 hover:bg-cyan hover:text-void transition-colors"
            title="Next"
          >
            ›
          </button>
        </>
      )}

      <div
        className="flex flex-col items-center gap-4 max-w-full max-h-full"
        onClick={(e) => e.stopPropagation()}
      >
        <img src={photo.url} alt={photo.caption ?? ""} className="max-w-full max-h-[70vh] object-contain" />
        <div className="flex flex-wrap items-center justify-center gap-3">
          {photos.length > 1 && (
            <span className="font-mono text-[10px] text-dim uppercase tracking-widest">
              {index + 1} / {photos.length}
            </span>
          )}
          <button
            onClick={() => onSetAvatar(photo)}
            disabled={isAvatar}
            className="font-mono text-[10px] uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-1.5 hover:bg-cyan hover:text-void transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-cyan"
          >
            {isAvatar ? "★ Current Profile" : "Set as Profile"}
          </button>
          <button
            onClick={() => onDelete(photo)}
            className="font-mono text-[10px] uppercase tracking-widest text-magenta border border-magenta/50 px-3 py-1.5 hover:bg-magenta hover:text-void transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
