/** Brand tokens as JS — keep in sync with globals.css.
 *  App chrome uses paper / ink / flash only.
 *  Poster style packs may use their own inks; never leak those into chrome. */

export const brand = {
  paper: "#fafafa",
  ink: "#0a0a0a",
  flash: "#ff2d92",
  butter: "#f8de7e",
  smoke: "#737373",
  hairline: "#e5e5e5",
  echo: "#ff2d92",
} as const;

export type BrandColor = keyof typeof brand;
