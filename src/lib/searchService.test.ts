import { describe, it, expect } from "vitest";
import { buildCacheKey, type SearchParams } from "./searchService";

const base: SearchParams = {
  query: "react",
  filters: { category: "Web Development", level: "Beginner" },
  page: 1,
  perPage: 12,
  tenantId: null,
};

describe("buildCacheKey", () => {
  it("is deterministic for identical params", () => {
    expect(buildCacheKey(base)).toBe(buildCacheKey({ ...base }));
  });

  it("normalises the query (trim + lowercase)", () => {
    expect(buildCacheKey({ ...base, query: "  REACT  " })).toBe(buildCacheKey(base));
  });

  it("defaults missing filters and tenant", () => {
    const key = buildCacheKey({
      query: "x",
      filters: {},
      page: 1,
      perPage: 10,
      tenantId: null,
    });
    expect(key).toContain('"c":"all"');
    expect(key).toContain('"l":"all"');
    expect(key).toContain('"t":"platform"');
  });

  it("changes when pagination changes", () => {
    expect(buildCacheKey({ ...base, page: 2 })).not.toBe(buildCacheKey(base));
    expect(buildCacheKey({ ...base, perPage: 24 })).not.toBe(buildCacheKey(base));
  });

  it("scopes the key by tenant", () => {
    expect(buildCacheKey({ ...base, tenantId: "tenant-a" })).not.toBe(
      buildCacheKey({ ...base, tenantId: "tenant-b" }),
    );
  });
});
