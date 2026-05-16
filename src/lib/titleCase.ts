/**
 * Convert a string to Title Case while preserving common acronyms and
 * lowercasing short connector words in the middle.
 */
const SMALL_WORDS = new Set(["and", "or", "the", "a", "an", "of", "for", "to", "in", "on", "at", "by"]);
const ACRONYMS = new Set(["IT", "HR", "QA", "API", "AI", "ML", "UX", "UI", "SRE", "VP", "CEO", "CTO", "CFO", "COO", "NGO", "B2B", "B2C", "KPI", "OKR", "SQL"]);

export function toTitleCase(input: string | null | undefined): string {
  if (!input) return "";
  const words = input.trim().split(/\s+/);
  return words
    .map((w, i) => {
      const upper = w.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      const lower = w.toLowerCase();
      if (i > 0 && i < words.length - 1 && SMALL_WORDS.has(lower)) return lower;
      // preserve hyphenated parts
      return lower
        .split("-")
        .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
        .join("-");
    })
    .join(" ");
}
