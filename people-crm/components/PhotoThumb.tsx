"use client";

import { useState } from "react";
import type { Photo } from "@/lib/supabase";

export default function PhotoThumb({
  photo,
  isAvatar,
  onOpen,
  onSetAvatar,
  onDelete,
  selectMode = false,
  selected = false,
  onToggleSelect,
}: {
  photo: Photo;
  isAvatar: boolean;
  onOpen: () => void;
  onSetAvatar: () => void;
  onDelete: () => void;
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`hud group relative aspect-square overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-[1.03] hover:z-10 ${
        selected
          ? "ring-2 ring-magenta shadow-[0_0_16px_rgba(255,46,136,0.35)]"
          : isAvatar
            ? "ring-2 ring-cyan shadow-[0_0_16px_rgba(47,232,214,0.35)]"
            : ""
      } ${selectMode ? "cursor-pointer" : "cursor-zoom-in"}`}
      onClick={selectMode ? onToggleSelect : onOpen}
    >
      {!loaded && <div className="absolute inset-0 bg-panel2 animate-pulse" />}
      <img
        src={photo.url}
        alt={photo.caption ?? ""}
        onLoad={() => setLoaded(true)}
        className={`w-full h-full object-cover transition-all duration-300 ${
          loaded ? "opacity-100 scale-100" : "opacity-0 scale-105"
        } ${selected ? "brightness-75" : ""}`}
      />

      {isAvatar && !selectMode && (
        <span className="absolute top-1 left-1 flex items-center gap-1 bg-void/85 text-cyan font-mono text-[9px] uppercase tracking-widest px-1.5 py-0.5">
          <StarIcon size={9} /> Profile
        </span>
      )}

      {selectMode ? (
        <span
          className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
            selected ? "bg-magenta border-magenta text-void" : "bg-void/70 border-fog/40 text-transparent"
          }`}
        >
          <CheckIcon size={11} />
        </span>
      ) : (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1 p-1 bg-gradient-to-t from-void/90 via-void/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          {!isAvatar && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSetAvatar();
              }}
              className="w-6 h-6 flex items-center justify-center text-cyan hover:bg-cyan/20 rounded-sm transition-colors"
              title="Set as profile photo"
            >
              <StarIcon size={12} />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="w-6 h-6 flex items-center justify-center text-magenta hover:bg-magenta/20 rounded-sm transition-colors"
            title="Delete"
          >
            <TrashIcon size={12} />
          </button>
        </div>
      )}
    </div>
  );
}

function StarIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7L12 2z" />
    </svg>
  );
}

function TrashIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2m2 0-1 14a1 1 0 01-1 1H7a1 1 0 01-1-1L5 6h14z" />
    </svg>
  );
}

function CheckIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M4 12l5 5L20 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
