import { describe, it, expect } from "vitest";
import { toTitleCase } from "./titleCase";

describe("toTitleCase", () => {
  it("returns empty string for null / undefined / empty", () => {
    expect(toTitleCase(null)).toBe("");
    expect(toTitleCase(undefined)).toBe("");
    expect(toTitleCase("")).toBe("");
  });

  it("title-cases simple phrases", () => {
    expect(toTitleCase("hello world")).toBe("Hello World");
  });

  it("lowercases small connector words in the middle only", () => {
    expect(toTitleCase("web development and design")).toBe("Web Development and Design");
    // first/last word are never lowercased even if they are small words
    expect(toTitleCase("the art of the deal")).toBe("The Art of the Deal");
  });

  it("preserves known acronyms in upper-case", () => {
    expect(toTitleCase("ngo report")).toBe("NGO Report");
    expect(toTitleCase("it and hr")).toBe("IT and HR");
  });

  it("title-cases each part of a hyphenated word", () => {
    expect(toTitleCase("machine-learning")).toBe("Machine-Learning");
  });

  it("trims and collapses surrounding whitespace", () => {
    expect(toTitleCase("  hello   world  ")).toBe("Hello World");
  });
});
