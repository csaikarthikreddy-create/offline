/** Derive an activity category from an event's words — no new config, no
 *  column: discover filters and the "needs a 4th" world both read this off
 *  the title + vibe the agent already wrote. Keyword match, first hit wins;
 *  everything unmatched is "hang". Client-safe (pure). */

export type Activity =
  | "sports"
  | "food"
  | "drinks"
  | "music"
  | "outdoors"
  | "chill"
  | "hang";

export const ACTIVITY_GLYPH: Record<Activity, string> = {
  sports: "🎾",
  food: "🍜",
  drinks: "🍸",
  music: "🎶",
  outdoors: "⛰️",
  chill: "☕",
  hang: "✶",
};

const RULES: [Activity, RegExp][] = [
  [
    "sports",
    /\b(tennis|pickle\s?ball|basketball|hoops|soccer|run|running|ride|bike|climb|gym|lift|yoga|pilates|swim|surf|ski|skate|volleyball|golf|match|pickup|doubles|4th|fourth)/i,
  ],
  [
    "food",
    /\b(dinner|brunch|lunch|breakfast|dumpling|taco|pizza|pasta|bbq|cook|potluck|supper|feast|bites|noodle|ramen|sushi|hotpot|picnic)/i,
  ],
  [
    "drinks",
    /\b(drinks|cocktail|wine|beer|spritz|sundowner|happy\s?hour|bar|natty|negroni|martini|byob|shots?)/i,
  ],
  [
    "music",
    /\b(dj|set|vinyl|record|listening|concert|gig|rave|dance|karaoke|band|aux|live\s?music|club)/i,
  ],
  [
    "outdoors",
    /\b(hike|hiking|trail|camp|beach|park|rooftop|garden|lake|river|sunset|sunrise|golden\s?hour|bonfire)/i,
  ],
  [
    "chill",
    /\b(coffee|study|book|craft|movie|film|game\s?night|board\s?game|hang|chill|cozy|paint|knit)/i,
  ],
];

export function eventActivity(title: string, vibe?: string | null): Activity {
  const hay = `${title} ${vibe ?? ""}`;
  for (const [act, re] of RULES) if (re.test(hay)) return act;
  return "hang";
}
