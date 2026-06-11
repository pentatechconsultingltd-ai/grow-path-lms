import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const PUBLIC_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/course-content/`;

const cache = new Map<string, { url: string; expires: number }>();

/** Returns true if the URL points to the private course-content bucket. */
export const isPrivateContentUrl = (url?: string | null): boolean =>
  !!url && url.startsWith(PUBLIC_PREFIX);

/**
 * Resolve a course-content URL to a short-lived signed URL.
 * For URLs not pointing to the private bucket, returns the URL as-is.
 */
export async function resolveContentUrl(url?: string | null): Promise<string | null> {
  if (!url) return null;
  if (!isPrivateContentUrl(url)) return url;

  const cached = cache.get(url);
  if (cached && cached.expires > Date.now() + 30_000) return cached.url;

  const { data, error } = await supabase.functions.invoke("get-content-url", {
    body: { url, expiresIn: 3600 },
  });
  if (error || !data?.signedUrl) return null;
  cache.set(url, { url: data.signedUrl, expires: Date.now() + 3600 * 1000 });
  return data.signedUrl;
}
