/** Brand tokens as JS — keep in sync with globals.css.
 *  App chrome uses paper / ink / flash only.
 *  Poster style packs may use their own inks; never leak those into chrome. */

export const brand = {
  paper: "#faf8f2",
  ink: "#211d17",
  flash: "#4a8bc2", // dusty sky — the chrome accent
  butter: "#f6e39c",
  powder: "#ddebf8",
  pink: "#ff2d92", // logo lockup only
  smoke: "#7a756c",
  hairline: "#e8e4da",
  echo: "#8fc0ea",
} as const;

export type BrandColor = keyof typeof brand;
