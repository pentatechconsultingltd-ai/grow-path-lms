import { supabase } from "@/integrations/supabase/client";

/** Stable per-browser key used to identify this device's session row. */
const KEY = "lov-session-key";

const getSessionKey = (): string => {
  let k = localStorage.getItem(KEY);
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem(KEY, k);
  }
  return k;
};

export const getCurrentSessionKey = () => getSessionKey();

const parseUA = (ua: string) => {
  let browser = "Unknown";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";

  let os = "Unknown";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  const device = /Mobile|Android|iPhone|iPad/i.test(ua) ? "Mobile" : "Desktop";
  return { browser, os, device };
};

/** Upsert a row for this browser session for the signed-in user. */
export const recordSession = async (userId: string) => {
  const ua = navigator.userAgent;
  const { browser, os, device } = parseUA(ua);
  await supabase.from("user_sessions").upsert(
    {
      user_id: userId,
      session_key: getSessionKey(),
      browser,
      os,
      device,
      user_agent: ua,
      last_active_at: new Date().toISOString(),
    },
    { onConflict: "user_id,session_key" }
  );
};
