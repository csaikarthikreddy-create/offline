/** The 3 MVP poster style packs. Gen-z pink + black energy —
 *  not cream/orange riso nostalgia. App chrome stays lib/brand.ts. */

export type StylePackId = "riso" | "gigflyer" | "program70s";

export interface StylePack {
  id: StylePackId;
  label: string;
  paper: string;
  inkA: string; // dominant ink
  inkB: string; // second ink
  text: string; // headline ink
}

export const STYLE_PACKS: Record<StylePackId, StylePack> = {
  /* default — black night, hot pink glow. sundowner energy. */
  riso: {
    id: "riso",
    label: "night flash",
    paper: "#0A0A0A",
    inkA: "#FF2D92",
    inkB: "#FF6BB5",
    text: "#FAFAFA",
  },
  /* bubblegum flyer — pink field, black type */
  gigflyer: {
    id: "gigflyer",
    label: "bubblegum",
    paper: "#FF2D92",
    inkA: "#0A0A0A",
    inkB: "#FAFAFA",
    text: "#0A0A0A",
  },
  /* deep night + pink stamp — on-brand, not plain white */
  program70s: {
    id: "program70s",
    label: "clean hit",
    paper: "#0A0A0A",
    inkA: "#FF2D92",
    inkB: "#FF6BB5",
    text: "#FAFAFA",
  },
};

export const packFor = (id: string): StylePack =>
  STYLE_PACKS[id as StylePackId] ?? STYLE_PACKS.riso;

const PACK_ORDER: StylePackId[] = ["riso", "gigflyer", "program70s"];

/** Deterministic pack pick when the host doesn't choose one. */
export const pickPack = (seed: string): StylePackId =>
  PACK_ORDER[
    [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % PACK_ORDER.length
  ];

export const FINE_PRINT = [
  "dress code: whatever survives the bike ride.",
  "byob also means bring your own opinions, sparingly.",
  "no plus-ones unless they're funnier than you.",
  "the playlist is a democracy with exactly one voter.",
  "lost & found closes when the host falls asleep.",
  "rsvp 'manifesting' is legally non-binding.",
];

export const pickFinePrint = (seed: string) =>
  FINE_PRINT[[...seed].reduce((a, c) => a + c.charCodeAt(0), 7) % FINE_PRINT.length];
