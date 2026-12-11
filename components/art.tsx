/* Visuel d'un jeu / d'une map : image locale, ou dégradé thématique avec le nom si absente. */
const PALETTES = [
  ["#3a0509", "#c1121f"], ["#0d2b0a", "#4cc417"], ["#1a1a1a", "#7a0b13"],
  ["#102b2b", "#2e9e7a"], ["#2b1a0d", "#c1701f"], ["#1e0d2b", "#7a2ec1"],
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function Art({ src, name, className = "", textClass = "text-sm" }: { src?: string | null; name: string; className?: string; textClass?: string }) {
  const [a, b] = PALETTES[hash(name) % PALETTES.length];
  return (
    <div className={`relative overflow-hidden bg-surface-2 ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className={`font-title absolute inset-0 flex items-center justify-center p-2 text-center leading-tight text-white/90 ${textClass}`}>{name}</span>
      )}
    </div>
  );
}
