import { describe, it, expect } from "vitest";
import { stripHtml, sanitizeHtml } from "./html";

describe("stripHtml", () => {
  it("returns empty string for null / undefined", () => {
    expect(stripHtml(null)).toBe("");
    expect(stripHtml(undefined)).toBe("");
  });

  it("removes tags and collapses whitespace", () => {
    expect(stripHtml("<p>Hello <b>world</b></p>")).toBe("Hello world");
  });

  it("drops script and style blocks entirely", () => {
    expect(stripHtml("<script>alert(1)</script>Hi")).toBe("Hi");
    expect(stripHtml("<style>.a{color:red}</style>Text")).toBe("Text");
  });

  it("decodes common HTML entities", () => {
    expect(stripHtml("Tom &amp; Jerry &lt;3")).toBe("Tom & Jerry <3");
  });
});

describe("sanitizeHtml", () => {
  it("returns empty string for null / undefined", () => {
    expect(sanitizeHtml(null)).toBe("");
    expect(sanitizeHtml(undefined)).toBe("");
  });

  it("keeps safe markup", () => {
    expect(sanitizeHtml("<p>ok</p>")).toContain("<p>ok</p>");
  });

  it("strips script tags (XSS protection — DE-09)", () => {
    const out = sanitizeHtml("<p>hi</p><script>alert(1)</script>");
    expect(out).not.toContain("<script");
    expect(out).toContain("<p>hi</p>");
  });

  it("strips inline event handlers", () => {
    const out = sanitizeHtml('<img src="x" onerror="alert(1)">');
    expect(out).not.toContain("onerror");
  });
});
