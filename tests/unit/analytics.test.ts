import { describe, expect, it } from "vitest";
import { classifyDevice, classifySource, isBot } from "@/lib/analytics-utils";

describe("analytics utils", () => {
  it("classifies devices", () => {
    expect(classifyDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148")).toBe("MOBILE");
    expect(classifyDevice("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari")).toBe("MOBILE");
    expect(classifyDevice("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe("TABLET");
    expect(classifyDevice("Mozilla/5.0 (Linux; Android 13; SM-X200) Safari")).toBe("TABLET");
    expect(classifyDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("DESKTOP");
    expect(classifyDevice(null)).toBe("OTHER");
  });
  it("detects bots", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("HeadlessChrome")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0)")).toBe(false);
  });
  it("classifies traffic sources without storing URLs", () => {
    expect(classifySource("https://l.instagram.com/?u=x", undefined)).toBe("instagram");
    expect(classifySource("https://www.google.co.in/", undefined)).toBe("google");
    expect(classifySource(undefined, undefined)).toBe("direct");
    expect(classifySource("https://example.org/a", "Insta_Story")).toBe("insta_story");
    expect(classifySource("https://meltsociety.in/x", undefined, "meltsociety.in")).toBe("internal");
    expect(classifySource("not a url", undefined)).toBe("direct");
  });
});
