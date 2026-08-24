"use client";

import { useState } from "react";

export default function InterestsInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const chips = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const [draft, setDraft] = useState("");

  function commitDraft() {
    const clean = draft.trim();
    if (!clean) return;
    if (!chips.includes(clean)) {
      onChange([...chips, clean].join(", "));
    }
    setDraft("");
  }

  function removeChip(chip: string) {
    onChange(chips.filter((c) => c !== chip).join(", "));
  }

  return (
    <div className="input flex flex-wrap items-center gap-1.5 min-h-[42px]">
      {chips.map((chip) => (
        <span
          key={chip}
          className="font-mono text-[10px] text-cyan border border-cyan/30 px-2 py-1 flex items-center gap-1.5"
        >
          {chip}
          <button
            type="button"
            onClick={() => removeChip(chip)}
            className="text-dim hover:text-magenta"
          >
            ×
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => {
          // Cho phép gõ dấu phẩy để tách nhanh, không cần bấm Enter
          if (e.target.value.includes(",")) {
            const parts = e.target.value.split(",");
            const last = parts.pop() ?? "";
            parts.forEach((p) => {
              const clean = p.trim();
              if (clean && !chips.includes(clean)) chips.push(clean);
            });
            onChange(chips.join(", "));
            setDraft(last);
            return;
          }
          setDraft(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitDraft();
          }
          if (e.key === "Backspace" && draft === "" && chips.length > 0) {
            removeChip(chips[chips.length - 1]);
          }
        }}
        onBlur={commitDraft}
        placeholder={chips.length === 0 ? "Type and press Enter..." : ""}
        className="flex-1 min-w-[100px] bg-transparent border-none outline-none font-body text-sm text-fog placeholder:text-dim"
      />
    </div>
  );
}
