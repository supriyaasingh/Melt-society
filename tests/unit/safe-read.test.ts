import { describe, expect, it, vi } from "vitest";
import { readOr } from "@/lib/safe-read";

describe("readOr", () => {
  it("returns the value when the read succeeds", async () => {
    await expect(readOr("x", [], async () => [1, 2])).resolves.toEqual([1, 2]);
  });
  it("returns the fallback and logs when the read throws", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(readOr("x", ["fallback"], async () => { throw new Error("DATABASE_URL is not configured"); })).resolves.toEqual(["fallback"]);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("DATABASE_URL is not configured"));
    spy.mockRestore();
  });
});
