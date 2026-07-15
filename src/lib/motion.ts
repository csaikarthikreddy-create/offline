/** One motion language for the whole app: springs, this spring.
 *  Import it — never redeclare stiffness/damping locally, so every
 *  screen's movement feels like the same hand made it. */
export const SPRING = { type: "spring", stiffness: 300, damping: 20 } as const;
