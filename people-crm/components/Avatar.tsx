function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({
  name,
  url,
  size = 48,
}: {
  name: string;
  url?: string | null;
  size?: number;
}) {
  return (
    <div
      className="flex-none rounded-full overflow-hidden border border-cyan/40 bg-panel2 flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {url ? (
        <img src={url} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span
          className="font-display font-semibold text-cyan"
          style={{ fontSize: size * 0.36 }}
        >
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
