"use client";

import { useState } from "react";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({
  name,
  url,
  size = 48,
  editable = false,
  uploading = false,
  onEdit,
}: {
  name: string;
  url?: string | null;
  size?: number;
  editable?: boolean;
  uploading?: boolean;
  onEdit?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <div
        className="relative w-full h-full rounded-full overflow-hidden border border-cyan/40 bg-gradient-to-br from-panel2 to-panel flex items-center justify-center"
        style={{
          boxShadow: "0 0 0 3px rgba(5,7,10,1), 0 0 0 4px rgba(47,232,214,0.25), 0 0 18px rgba(47,232,214,0.08)",
        }}
      >
        {url && (
          <img
            key={url}
            src={url}
            alt={name}
            onLoad={() => setLoaded(true)}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              loaded ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        {(!url || !loaded) && (
          <span
            className="absolute inset-0 flex items-center justify-center font-display font-semibold bg-gradient-to-br from-cyan to-magenta bg-clip-text text-transparent"
            style={{ fontSize: size * 0.36 }}
          >
            {getInitials(name)}
          </span>
        )}

        {editable && (
          <button
            type="button"
            onClick={onEdit}
            disabled={uploading}
            className="absolute inset-0 flex items-center justify-center bg-void/0 hover:bg-void/70 opacity-0 hover:opacity-100 transition-all duration-200 cursor-pointer disabled:cursor-wait"
            title="Change profile photo"
          >
            {uploading ? (
              <span className="w-4 h-4 border-2 border-cyan/30 border-t-cyan rounded-full animate-spin" />
            ) : (
              <CameraIcon size={size} />
            )}
          </button>
        )}
      </div>

      {editable && !uploading && (
        <button
          type="button"
          onClick={onEdit}
          title="Change profile photo"
          className="absolute bottom-0 right-0 flex items-center justify-center rounded-full bg-cyan text-void border-2 border-void hover:bg-fog transition-colors"
          style={{ width: Math.max(20, size * 0.32), height: Math.max(20, size * 0.32) }}
        >
          <CameraIcon size={size * 0.6} solid />
        </button>
      )}
    </div>
  );
}

function CameraIcon({ size, solid = false }: { size: number; solid?: boolean }) {
  const iconSize = Math.max(12, size * 0.3);
  return (
    <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" className="text-cyan" style={solid ? { color: "#05070A" } : undefined}>
      <path
        d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
