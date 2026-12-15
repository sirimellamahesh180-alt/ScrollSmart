import { describe, expect, it } from "vitest";
import { updateProgressMetrics } from "./metrics.js";

describe("server-owned learning progress", () => {
  it("does not award watched time or completion for a seek-ahead", () => {
    expect(updateProgressMetrics(
      { positionSeconds: 0, watchedSeconds: 0, lastHeartbeatAtMs: 70_000 },
      100,
      100,
      100_000,
    )).toEqual({ positionSeconds: 100, watchedSeconds: 0, completed: false });
  });

  it("derives completion from plausible playback time and lesson duration", () => {
    expect(updateProgressMetrics(
      { positionSeconds: 20, watchedSeconds: 90, lastHeartbeatAtMs: 90_000, completionVerified: true },
      25,
      100,
      100_000,
    )).toEqual({ positionSeconds: 25, watchedSeconds: 100, completed: true });
  });

  it("does not preserve completion records created by the old client-trusting flow", () => {
    expect(updateProgressMetrics(
      { positionSeconds: 99, completed: true, lastHeartbeatAtMs: 100_000 },
      99,
      100,
      100_000,
    ).completed).toBe(false);
  });
});
