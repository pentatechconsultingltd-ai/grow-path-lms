/**
 * Lightweight /status page.
 *
 * Designed to be ultra-minimal and dependency-free so it can render even when
 * the rest of the app misbehaves. No data fetching, no contexts, no UI kit —
 * just plain elements styled with semantic tokens.
 *
 * A fully static fallback also exists at /status.html so users can reach a
 * status page even if the React bundle fails to boot.
 */
const Status = () => {
  const ts = new Date().toLocaleString();
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
      <section className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <span
            aria-hidden
            className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 ring-4 ring-green-500/20"
          />
          <h1 className="text-xl font-semibold">Service is online</h1>
        </div>
        <p className="text-muted-foreground mb-4">
          This lightweight status page is intentionally minimal so it can render
          even if the main UI fails.
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          <li>Web server: reachable</li>
          <li>React bundle: loaded</li>
          <li>Routing: working</li>
        </ul>
        <div className="flex flex-wrap gap-3 mt-6">
          <a
            href="/"
            className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
          >
            Back to home
          </a>
          <a
            href="/status.html"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-border text-sm"
          >
            Static fallback
          </a>
        </div>
        <p className="text-xs text-muted-foreground mt-6">Loaded at {ts}</p>
      </section>
    </main>
  );
};

export default Status;
