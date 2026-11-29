import { describe, expect, it } from "vitest";
import { customEventPayload } from "./useObs";
import { isEnvelope, relayEnvelope } from "./obsRelay";

describe("OBS custom events", () => {
  const env = relayEnvelope({ type: "hello" }, "screen");
  it("accepts the payload as real OBS sends it (unwrapped)", () => {
    expect(isEnvelope(customEventPayload(env), "screen")).toBe(true);
  });
  it("accepts the documented wrapped shape too", () => {
    expect(isEnvelope(customEventPayload({ eventData: env }), "screen")).toBe(true);
  });
  it("ignores other apps' events", () => {
    expect(isEnvelope(customEventPayload({ eventData: { foo: 1 } }), "screen")).toBe(false);
  });
});
