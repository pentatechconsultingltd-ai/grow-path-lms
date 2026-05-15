import DOMPurify from "isomorphic-dompurify";

/** Strip all HTML tags and decode entities — for use in cards / previews. */
export const stripHtml = (html?: string | null): string => {
  if (!html) return "";
  const text = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text;
};

/** Sanitize HTML for safe rendering with dangerouslySetInnerHTML. */
export const sanitizeHtml = (html?: string | null): string =>
  html ? DOMPurify.sanitize(html) : "";
