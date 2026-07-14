/** Routes that go full-bleed — no chrome, you're in the moment.
 *  Read by both the top bar and the bottom tab bar. */
export const HIDE_NAV = [
  /^\/e\/[^/]+\/shot$/,
  /^\/e\/[^/]+\/checkin$/,
  /^\/e\/[^/]+\/door$/,
];

export function hideNav(pathname: string) {
  return HIDE_NAV.some((re) => re.test(pathname));
}
