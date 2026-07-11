/** The 3 MVP style packs. Ink pairs are grounded in ui-ux-pro-max color-domain
 *  results (Social Media App rose+blue; Local Events orange; Bold Typography
 *  vermilion) — 2–3 inks + grain per the design law. */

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
  riso: {
    id: "riso",
    label: "riso",
    paper: "#FFF1F2",
    inkA: "#E11D48",
    inkB: "#2563EB",
    text: "#0A0A0A",
  },
  gigflyer: {
    id: "gigflyer",
    label: "gig flyer",
    paper: "#FAFAFA",
    inkA: "#0A0A0A",
    inkB: "#FF3D00",
    text: "#0A0A0A",
  },
  program70s: {
    id: "program70s",
    label: "70s program",
    paper: "#FFF7ED",
    inkA: "#EA580C",
    inkB: "#881337",
    text: "#881337",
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
