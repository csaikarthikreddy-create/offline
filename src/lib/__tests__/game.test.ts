import { describe, it, expect } from "vitest";
import {
  stampsFor,
  seasonOf,
  isFullMoon,
  misprintFor,
  levelName,
  weekStreak,
  ROLL_FRAMES,
} from "../stamps";
import { daypart } from "../daypart";
import { fmtTime, fmtDate, tzParts } from "../dates";
import { rateLimit } from "../ratelimit";

/** The game layer + club clock — the rules the UI leans on. All calendar
 *  logic must read America/New_York regardless of the process TZ. */

// 2026-07-10 23:00 UTC = 7pm July 10 in the club
const evening = new Date("2026-07-10T23:00:00Z");
// 2026-01-01 03:00 UTC = 10pm DEC 31 in the club — the classic UTC trap
const nyeLate = new Date("2026-01-01T03:00:00Z");

describe("club clock (dates.ts)", () => {
  it("formats in the club timezone, not the server's", () => {
    expect(fmtTime(evening)).toBe("7:00pm");
    expect(fmtDate(nyeLate)).toBe("wed, dec 31");
  });

  it("tzParts reads calendar fields on the club's side of midnight", () => {
    const p = tzParts(nyeLate);
    expect([p.month, p.day, p.year, p.hour]).toEqual([11, 31, 2025, 22]);
  });

  it("daypart speaks the club clock", () => {
    expect(daypart(evening)).toBe("evening");
    expect(daypart(nyeLate)).toBe("night");
    expect(daypart(new Date("2026-07-10T12:00:00Z"))).toBe("morning"); // 8am club
  });
});

describe("seasons", () => {
  it("names calendar seasons with the year tag", () => {
    expect(seasonOf(new Date("2026-07-10T23:00:00Z"))).toBe("summer '26");
    expect(seasonOf(new Date("2026-04-10T12:00:00Z"))).toBe("spring '26");
  });

  it("a UTC-january instant that is still december in the club is winter of the OLD year label", () => {
    // dec 31 2025 in the club — winter '25 side of the boundary
    expect(seasonOf(nyeLate)).toBe("winter '25");
  });

  it("rolls hold 12 frames", () => {
    expect(ROLL_FRAMES).toBe(12);
  });
});

describe("stamps", () => {
  const night = (over: Partial<Parameters<typeof stampsFor>[0][0]> = {}) => ({
    eventId: "e1",
    title: "tennis at the oval",
    startsAt: evening,
    guestNumber: 2,
    isHost: false,
    ...over,
  });

  it("every night mints exactly one ep stamp with name + date + season", () => {
    const s = stampsFor([night()], 500);
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({
      ep: true,
      label: "tennis at the oval",
      sub: "jul 10",
      season: "summer '26",
      rare: false,
    });
  });

  it("common circumstances are glyphs on the ep die, not extra stamps", () => {
    const [host] = stampsFor([night({ isHost: true })], 500);
    expect(host.glyph).toBe("♛");
    const [morning] = stampsFor(
      [night({ startsAt: new Date("2026-07-12T12:00:00Z") })], // 8am sunday
      500,
    );
    expect(morning.glyph).toBe("☼");
  });

  it("first yes earns a separate rare stamp", () => {
    const s = stampsFor([night({ guestNumber: 1 })], 500);
    expect(s.filter((x) => x.rare).map((x) => x.label)).toContain("first yes");
  });

  it("founding hundred opens the book; later members get nothing extra", () => {
    expect(stampsFor([night()], 42).some((x) => x.id === "founding")).toBe(true);
    expect(stampsFor([night()], 101).some((x) => x.id === "founding")).toBe(false);
  });

  it("full moon math is stable", () => {
    // 2026-07-29 is within a day of full per the synodic approximation
    expect(isFullMoon(new Date("2026-07-29T12:00:00Z"))).toBe(true);
    expect(isFullMoon(new Date("2026-07-15T12:00:00Z"))).toBe(false);
  });
});

describe("develop lottery + ladder", () => {
  it("misprints are deterministic per shot identity", () => {
    expect(misprintFor("u1", "party")).toBe(misprintFor("u1", "party"));
  });

  it("levels climb only with repeat co-presence", () => {
    expect(levelName(1)).toBeNull();
    expect(levelName(2)).toBe("not a coincidence");
    expect(levelName(5)).toBe("your people");
    expect(levelName(10)).toBe("day ones");
  });
});

describe("week streak", () => {
  const now = new Date("2026-07-15T12:00:00Z"); // a Wednesday
  const wksAgo = (n: number) => new Date(+now - n * 7 * 86400000);

  it("counts consecutive weeks back from now", () => {
    expect(weekStreak([now, wksAgo(1), wksAgo(2)], now)).toBe(3);
  });

  it("a gap breaks it", () => {
    expect(weekStreak([now, wksAgo(1), wksAgo(3)], now)).toBe(2);
  });

  it("the current week is grace — last week still counts", () => {
    expect(weekStreak([wksAgo(1), wksAgo(2)], now)).toBe(2);
  });

  it("nothing recent = no streak", () => {
    expect(weekStreak([wksAgo(4), wksAgo(5)], now)).toBe(0);
    expect(weekStreak([], now)).toBe(0);
  });
});

describe("activity categorizer", () => {
  it("reads the activity off the words the agent wrote", async () => {
    const { eventActivity } = await import("../activity");
    expect(eventActivity("doubles at the courts", "tennis, golden hour")).toBe("sports");
    expect(eventActivity("need a 4th", "")).toBe("sports");
    expect(eventActivity("dumplings at dusk", "steamy, gold")).toBe("food");
    expect(eventActivity("rooftop sundowner", "spritzes")).toBe("drinks");
    expect(eventActivity("saturday hike", "trail, lake")).toBe("outdoors");
    expect(eventActivity("living room listening party", "vinyl")).toBe("music");
    expect(eventActivity("something vague", "")).toBe("hang");
  });
});

describe("rate limiter", () => {
  it("allows up to max then throws the friendly error", () => {
    for (let i = 0; i < 5; i++) rateLimit("test-key", 5, 60_000, "testing");
    expect(() => rateLimit("test-key", 5, 60_000, "testing")).toThrow(/easy/);
  });
});
