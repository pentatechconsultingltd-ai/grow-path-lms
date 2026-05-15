import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/contexts/AuthContext";
import { AuthDialogProvider } from "@/contexts/AuthDialogContext";
import { TenantProvider } from "@/contexts/TenantContext";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import App from "./App.tsx";
import "./index.css";

// Single QueryClient at the top, with persistent caching defaults so revisits
// show cached data instantly while revalidating in the background.
// Single QueryClient at the root.
//
// Query defaults:
//   - staleTime 5m: cached data is reused for remounts within 5 minutes (no spinner).
//   - gcTime 10m:   keep results in memory for back-navigation.
//   - refetchOnWindowFocus: false — avoids spurious "loading" states on tab switch.
//   - refetchOnReconnect: true  — silently revalidate when the network comes back.
//   - refetchOnMount: false — render cached data instantly; background revalidation
//     still happens through explicit invalidations after mutations.
//   - retry: 1 — single retry on transient failures.
//
// Mutation defaults:
//   We deliberately do NOT register a global onSuccess that calls
//   invalidateQueries() with no key — that would re-introduce loading states
//   across the entire app. Instead, each mutation should invalidate only the
//   specific query keys it affects. Examples (documented at the call site):
//     - course publish        → invalidate ['courses'], ['instructor-dashboard']
//     - enrollment / progress → invalidate ['enrollments', userId], ['student-dashboard']
//     - user role change      → invalidate ['users'], ['admin-dashboard']
//     - notifications mark    → invalidate ['notifications', userId]
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchOnMount: false,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
});

const rootEl = document.getElementById("root")!;

/**
 * Hard short-circuit for /status.
 *
 * We render a tiny inline HTML page directly into #root *before* mounting any
 * providers (Helmet, QueryClient, Router, Auth, Tenant). That way, even if any
 * of those providers throw at boot — or if a duplicate React instance breaks
 * hooks — users can still reach /status and see that the server is alive.
 *
 * The full React /status route still exists for in-app navigation; this is
 * purely a safety net for catastrophic boot failures.
 */
if (typeof window !== "undefined" && window.location.pathname === "/status") {
  rootEl.innerHTML = `
    <main style="min-height:100vh;display:flex;align-items:center;justify-content:center;
                 padding:24px;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;
                 background:#0b0b10;color:#e8e8ee;">
      <section style="max-width:560px;width:100%;background:#15151c;border:1px solid #2a2a35;
                      border-radius:16px;padding:32px;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
          <span style="width:10px;height:10px;border-radius:999px;background:#22c55e;
                       box-shadow:0 0 0 4px rgba(34,197,94,.15);display:inline-block;"></span>
          <h1 style="margin:0;font-size:20px;">Service is online</h1>
        </div>
        <p style="color:#b3b3c0;line-height:1.5;margin:0 0 16px;">
          Lightweight status page. Renders without the main app bundle.
        </p>
        <a href="/" style="display:inline-block;padding:10px 14px;border-radius:10px;
                          background:#2563eb;color:#fff;text-decoration:none;font-weight:500;">
          Back to home
        </a>
      </section>
    </main>`;
} else {
  try {
    createRoot(rootEl).render(
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <BrowserRouter>
              <TenantProvider>
                <AuthProvider>
                  <AuthDialogProvider>
                    <App />
                  </AuthDialogProvider>
                </AuthProvider>
              </TenantProvider>
            </BrowserRouter>
          </ThemeProvider>
        </QueryClientProvider>
      </HelmetProvider>
    );
  } catch (err) {
    // Last-resort fallback: surface a link to /status so users aren't stuck
    // on a blank screen if the React tree fails catastrophically at mount.
    console.error("App boot failed:", err);
    rootEl.innerHTML = `
      <main style="min-height:100vh;display:flex;align-items:center;justify-content:center;
                   padding:24px;font-family:system-ui,sans-serif;background:#0b0b10;color:#e8e8ee;">
        <div style="max-width:480px;text-align:center;">
          <h1>Something went wrong</h1>
          <p style="color:#b3b3c0;">The app failed to start. You can still check service status.</p>
          <a href="/status" style="color:#7aa7ff;">Open status page →</a>
        </div>
      </main>`;
  }
}

