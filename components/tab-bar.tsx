"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Accueil", icon: "M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" },
  { href: "/new", label: "Partie", icon: "M12 5v14M5 12h14", accent: true },
  { href: "/history", label: "Historique", icon: "M12 8v5l3 2M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5" },
  { href: "/stats", label: "Stats", icon: "M4 20V10M10 20V4M16 20v-8M22 20H2" },
  { href: "/profile", label: "Profil", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" },
];

export function TabBar({ badge }: { badge: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Navigation" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur">
      <ul className="mx-auto flex max-w-3xl">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} aria-current={active ? "page" : undefined} className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? "text-toxic" : "text-muted"}`}>
                <span className={t.accent ? `grid h-9 w-9 place-items-center rounded-full ${active ? "bg-toxic text-black" : "bg-blood text-white"}` : ""}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={t.icon} /></svg>
                </span>
                {!t.accent && t.label}
                {t.href === "/" && badge > 0 && (
                  <span className="absolute right-[22%] top-2 grid min-h-5 min-w-5 place-items-center rounded-full bg-blood px-1 text-[11px] font-bold text-white">{badge}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
