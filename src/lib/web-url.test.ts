import { describe, expect, it } from "vitest";
import { getStandaloneWebUrl } from "./web-url";

describe("standalone website link detection", () => {
  it("recognises full links, www links and bare domains", () => {
    expect(getStandaloneWebUrl("https://example.com/path?q=1")).toBe("https://example.com/path?q=1");
    expect(getStandaloneWebUrl("www.example.com/offer")).toBe("https://www.example.com/offer");
    expect(getStandaloneWebUrl("example.com")).toBe("https://example.com");
  });

  it("allows harmless surrounding punctuation", () => {
    expect(getStandaloneWebUrl("(https://example.com)")).toBe("https://example.com");
  });

  it("does not mistake messages, embedded links or non-web schemes for a standalone link", () => {
    expect(getStandaloneWebUrl("Please check example.com for me")).toBeNull();
    expect(getStandaloneWebUrl("https://example.com and another thing")).toBeNull();
    expect(getStandaloneWebUrl("javascript:alert(1)")).toBeNull();
    expect(getStandaloneWebUrl("not a link")).toBeNull();
  });
});