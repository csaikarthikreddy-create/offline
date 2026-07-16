import { describe, it, expect } from "vitest";
import { wallClockToUtc, formatInZone } from "../timezone";
import { assertClean, setModerator } from "../moderation";
import { sign, verify } from "../secrets";

/** Coverage for the correctness-critical bits added in the hardening pass:
 *  timezone conversion (the events-product cardinal sin), content moderation,
 *  and per-purpose token signing. */

describe("timezone — wall clock → UTC instant", () => {
  it("interprets a summer wall-clock in EDT (-4)", () => {
    // 9pm July 18 in New York (EDT) = 01:00 UTC July 19
    expect(wallClockToUtc("2026-07-18T21:00:00", "America/New_York").toISOString())
      .toBe("2026-07-19T01:00:00.000Z");
  });

  it("interprets a winter wall-clock in EST (-5)", () => {
    // 9pm Jan 15 in New York (EST) = 02:00 UTC Jan 16
    expect(wallClockToUtc("2026-01-15T21:00:00", "America/New_York").toISOString())
      .toBe("2026-01-16T02:00:00.000Z");
  });

  it("interprets the same wall-clock differently across zones", () => {
    const ny = wallClockToUtc("2026-07-18T21:00:00", "America/New_York");
    const la = wallClockToUtc("2026-07-18T21:00:00", "America/Los_Angeles");
    // LA's 9pm is 3h later in absolute time than NY's 9pm
    expect(+la - +ny).toBe(3 * 60 * 60 * 1000);
  });

  it("round-trips: the venue's zone shows the host's stated clock", () => {
    const utc = wallClockToUtc("2026-07-18T21:00:00", "America/New_York");
    const shown = formatInZone(utc, "America/New_York", {
      hour: "numeric",
      minute: "2-digit",
    });
    expect(shown).toBe("9:00 PM");
  });

  it("passes through an already-zoned string untouched", () => {
    expect(wallClockToUtc("2026-07-18T21:00:00Z", "America/New_York").toISOString())
      .toBe("2026-07-18T21:00:00.000Z");
  });
});

describe("moderation — structural spam guard", () => {
  it("accepts an ordinary invite", async () => {
    await expect(assertClean("tacos at mine friday 7pm", "invite")).resolves
      .toBeUndefined();
  });

  it("rejects a link flood", async () => {
    await expect(
      assertClean("free money http://a.com http://b.com http://c.com", "message"),
    ).rejects.toThrow(/held back/);
  });

  it("rejects a character wall", async () => {
    await expect(assertClean("a".repeat(40), "message")).rejects.toThrow(
      /held back/,
    );
  });

  it("routes through an external moderator when set, and fails open on its errors", async () => {
    setModerator(async (t) => (t.includes("bad") ? "not allowed" : null));
    await expect(assertClean("this is bad", "message")).rejects.toThrow(
      /not allowed/,
    );
    await expect(assertClean("this is fine", "message")).resolves.toBeUndefined();
    // a throwing classifier must not block posting
    setModerator(async () => {
      throw new Error("classifier down");
    });
    await expect(assertClean("hello there", "message")).resolves.toBeUndefined();
    setModerator(async () => null); // reset
  });
});

describe("secrets — per-purpose signing", () => {
  it("is deterministic and verifiable", () => {
    const t = sign("session", "user_123");
    expect(verify("session", "user_123", t)).toBe(true);
  });

  it("rejects a tampered payload", () => {
    const t = sign("session", "user_123");
    expect(verify("session", "user_999", t)).toBe(false);
  });

  it("does not let one purpose's token verify under another", () => {
    const doorTok = sign("door", "evt_1");
    // same payload, different purpose → must not cross-validate
    expect(verify("shot-link", "evt_1", doorTok)).toBe(false);
  });
});
