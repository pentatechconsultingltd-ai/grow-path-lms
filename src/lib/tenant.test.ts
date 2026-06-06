import { describe, it, expect } from "vitest";
import {
  SLUG_REGEX,
  RESERVED_SUBDOMAINS,
  hexToHslChannels,
  resolveTenantSlug,
  TENANT_TYPE_LABEL,
} from "./tenant";

describe("SLUG_REGEX", () => {
  it("accepts valid lowercase slugs", () => {
    expect(SLUG_REGEX.test("strathmore")).toBe(true);
    expect(SLUG_REGEX.test("acme-corp")).toBe(true);
    expect(SLUG_REGEX.test("abc")).toBe(true);
  });

  it("rejects too-short, uppercase, or illegal-character slugs", () => {
    expect(SLUG_REGEX.test("ab")).toBe(false); // min length 3
    expect(SLUG_REGEX.test("Strathmore")).toBe(false); // uppercase
    expect(SLUG_REGEX.test("-acme")).toBe(false); // leading hyphen
    expect(SLUG_REGEX.test("acme_corp")).toBe(false); // underscore
  });
});

describe("RESERVED_SUBDOMAINS", () => {
  it("reserves system subdomains", () => {
    expect(RESERVED_SUBDOMAINS.has("www")).toBe(true);
    expect(RESERVED_SUBDOMAINS.has("admin")).toBe(true);
    expect(RESERVED_SUBDOMAINS.has("strathmore")).toBe(false);
  });
});

describe("hexToHslChannels", () => {
  it("converts white / black / red correctly", () => {
    expect(hexToHslChannels("#FFFFFF")).toBe("0 0% 100%");
    expect(hexToHslChannels("#000000")).toBe("0 0% 0%");
    expect(hexToHslChannels("#FF0000")).toBe("0 100% 50%");
  });

  it("works without a leading # and is case-insensitive", () => {
    expect(hexToHslChannels("00ff00")).toBe("120 100% 50%");
  });

  it("returns null for malformed hex", () => {
    expect(hexToHslChannels("#xyz")).toBeNull();
    expect(hexToHslChannels("#FFF")).toBeNull(); // 3-digit shorthand unsupported
  });
});

describe("resolveTenantSlug", () => {
  it("returns null on localhost (jsdom default host)", () => {
    // jsdom serves pages from http://localhost, which is treated as preview
    expect(resolveTenantSlug()).toBeNull();
  });
});

describe("TENANT_TYPE_LABEL", () => {
  it("maps org-type keys to display labels", () => {
    expect(TENANT_TYPE_LABEL.institution).toBe("Institution");
    expect(TENANT_TYPE_LABEL.corporate).toBe("Corporate");
    expect(TENANT_TYPE_LABEL.ngo).toBe("NGO / Org");
    expect(TENANT_TYPE_LABEL.individual).toBe("Individual");
  });
});
