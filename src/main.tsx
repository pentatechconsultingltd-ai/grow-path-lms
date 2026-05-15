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

createRoot(document.getElementById("root")!).render(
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
