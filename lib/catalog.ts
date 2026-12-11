// Catalogue des jeux et maps Zombies (Black Ops). Source : Call of Duty Wiki.
// Le seed est idempotent (upsert par slug) : ajouter une entrée ici suffit,
// elle apparaît au prochain démarrage. Penser à relancer `npm run logos`.

export type CatalogGame = { slug: string; name: string; year: number; maps: string[] };

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " et ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const CATALOG: CatalogGame[] = [
  {
    slug: "black-ops",
    name: "Black Ops",
    year: 2010,
    maps: [
      "Kino der Toten", "Five", "Ascension", "Call of the Dead", "Shangri-La", "Moon",
      "Nacht der Untoten", "Verrückt", "Shi No Numa", "Der Riese", "Dead Ops Arcade",
    ],
  },
  {
    slug: "black-ops-ii",
    name: "Black Ops II",
    year: 2012,
    maps: [
      "TranZit", "Bus Depot", "Town", "Farm", "Nuketown Zombies", "Die Rise",
      "Mob of the Dead", "Buried", "Origins",
    ],
  },
  {
    slug: "black-ops-iii",
    name: "Black Ops III",
    year: 2015,
    maps: [
      "Shadows of Evil", "The Giant", "Der Eisendrache", "Zetsubou No Shima", "Gorod Krovi",
      "Revelations", "Nacht der Untoten (Chronicles)", "Verrückt (Chronicles)", "Shi No Numa (Chronicles)",
      "Kino der Toten (Chronicles)", "Der Riese (Chronicles)", "Ascension (Chronicles)",
      "Shangri-La (Chronicles)", "Moon (Chronicles)", "Origins (Chronicles)",
    ],
  },
  {
    slug: "black-ops-4",
    name: "Black Ops 4",
    year: 2018,
    maps: [
      "IX", "Voyage of Despair", "Blood of the Dead", "Classified", "Dead of the Night",
      "Ancient Evil", "Alpha Omega", "Tag der Toten",
    ],
  },
  {
    slug: "black-ops-cold-war",
    name: "Black Ops Cold War",
    year: 2020,
    maps: ["Die Maschine", "Firebase Z", "Mauer der Toten", "Forsaken", "Outbreak"],
  },
  {
    slug: "black-ops-6",
    name: "Black Ops 6",
    year: 2024,
    maps: ["Liberty Falls", "Terminus", "Citadelle des Morts", "The Tomb", "Shattered Veil", "Reckoning"],
  },
  {
    slug: "black-ops-7",
    name: "Black Ops 7",
    year: 2025,
    // À compléter au fil des saisons (voir Call of Duty Wiki).
    maps: ["Ashes of the Damned", "Astra Malorum", "Paradox Junction", "Totenreich", "Exit 115 (Survie)"],
  },
];
