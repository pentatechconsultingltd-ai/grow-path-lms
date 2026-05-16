import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileText, AlertCircle } from "@/components/icons";

interface PublicReportData {
  type: string;
  summary: Record<string, unknown>;
  created_at: string;
  expires_at: string;
  tenant: { name: string; brand_color?: string; logo_url?: string | null };
  csv_url: string | null;
  pdf_url: string | null;
}

const PublicReport = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicReportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/public-report?token=${token}`;
    fetch(url)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load");
        return j;
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="p-12 text-center text-muted-foreground">Loading…</div>;
  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-10 w-10 mx-auto mb-3 text-destructive" />
            <p className="font-medium">{error}</p>
            <p className="text-sm text-muted-foreground mt-2">This shared report link may have expired.</p>
          </CardContent>
        </Card>
      </div>
    );
  if (!data) return null;

  const brand = data.tenant.brand_color || "#3b82f6";

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-card" style={{ borderTopWidth: 4, borderTopColor: brand }}>
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-3">
          {data.tenant.logo_url && <img src={data.tenant.logo_url} alt="" className="h-8" />}
          <div>
            <p className="text-sm text-muted-foreground">{data.tenant.name}</p>
            <h1 className="text-lg font-semibold capitalize">{data.type} report</h1>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
            <p className="text-xs text-muted-foreground">
              Generated {new Date(data.created_at).toLocaleString()} · Link expires{" "}
              {new Date(data.expires_at).toLocaleDateString()}
            </p>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {Object.entries(data.summary)
              .filter(([, v]) => typeof v !== "object")
              .map(([k, v]) => (
                <div key={k} className="rounded-lg border p-3">
                  <p className="text-xs uppercase text-muted-foreground">{k.replace(/_/g, " ")}</p>
                  <p className="text-lg font-semibold">{String(v)}</p>
                </div>
              ))}
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          {data.pdf_url && (
            <Button asChild>
              <a href={data.pdf_url} target="_blank" rel="noreferrer">
                <FileText className="h-4 w-4 mr-2" />
                Download PDF
              </a>
            </Button>
          )}
          {data.csv_url && (
            <Button variant="outline" asChild>
              <a href={data.csv_url} target="_blank" rel="noreferrer">
                <Download className="h-4 w-4 mr-2" />
                Download CSV
              </a>
            </Button>
          )}
        </div>
      </main>
    </div>
  );
};

export default PublicReport;
