import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Auth debug panel — DEV ONLY.
 * The entire module is hard-gated by `import.meta.env.DEV` at the call site
 * (see App.tsx) so it is tree-shaken out of the production bundle.
 *
 * Shows: current state, last transition timestamp, whether the initial session
 * was hydrated from localStorage cache or from a network call, and the role.
 */
const STORAGE_KEY = "lh:auth-debug:dismissed";

type Source = "cache" | "network" | "none";

const detectSource = (): Source => {
  try {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const ref = url?.match(/https?:\/\/([^.]+)\./)?.[1];
    if (!ref) return "none";
    const raw = localStorage.getItem(`sb-${ref}-auth-token`);
    return raw ? "cache" : "network";
  } catch {
    return "none";
  }
};

const AuthDebugPanel = () => {
  const { user, initialising, userRole, roleLoading } = useAuth();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try { return sessionStorage.getItem(STORAGE_KEY) === "1"; } catch { return false; }
  });
  const [source] = useState<Source>(() => detectSource());
  const [lastChange, setLastChange] = useState<string>(() => new Date().toLocaleTimeString());
  const [lastState, setLastState] = useState<string>("");

  const state = initialising
    ? "initialising"
    : user
      ? (roleLoading && !userRole ? "authenticated (role loading)" : "authenticated")
      : "unauthenticated";

  useEffect(() => {
    if (state !== lastState) {
      setLastState(state);
      setLastChange(new Date().toLocaleTimeString());
    }
  }, [state, lastState]);

  if (dismissed) return null;

  const dismiss = () => {
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch {}
    setDismissed(true);
  };

  return (
    <div
      className="fixed bottom-3 left-3 z-[9998] w-[260px] rounded-md border border-border/60 bg-background/95 p-3 text-[11px] font-mono shadow-lg backdrop-blur"
      role="status"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold uppercase tracking-wider text-primary">auth · dev</span>
        <button
          onClick={dismiss}
          className="rounded px-1.5 py-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Dismiss"
        >×</button>
      </div>
      <dl className="space-y-1">
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">state</dt><dd className="truncate">{state}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">since</dt><dd>{lastChange}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">source</dt><dd>{source}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">role</dt><dd>{userRole ?? "—"}</dd></div>
        {user && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">user</dt><dd className="truncate">{user.email}</dd></div>}
      </dl>
    </div>
  );
};

export default AuthDebugPanel;
