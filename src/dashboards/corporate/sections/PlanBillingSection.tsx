import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate } from "../context";
import { Download } from "@/components/icons";

interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  currency: string;
  status: string;
  period_start: string | null;
  period_end: string | null;
  issued_at: string;
  paid_at: string | null;
  pdf_url: string | null;
}

const fmtMoney = (n: number, cur: string) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: cur || "KES" }).format(n);

const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString() : "—");

export const PlanBillingSection = () => {
  const { tenant } = useCorporate();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [seatsUsed, setSeatsUsed] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      const [{ data: inv }, { count }] = await Promise.all([
        supabase
          .from("tenant_invoices")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("issued_at", { ascending: false }),
        supabase
          .from("user_roles")
          .select("user_id", { count: "exact", head: true })
          .eq("tenant_id", tenant.id)
          .eq("role", "student"),
      ]);
      setInvoices((inv ?? []) as Invoice[]);
      setSeatsUsed(count ?? 0);
      setLoading(false);
    })();
  }, [tenant?.id]);

  if (!tenant) return null;

  const seatPct = tenant.seat_limit ? Math.round(((seatsUsed ?? 0) / tenant.seat_limit) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Plan & billing</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-sm text-muted-foreground">Current plan</span>
            <Badge variant="outline" className="capitalize">{tenant.plan}</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-sm text-muted-foreground">Monthly amount</span>
            <span className="font-medium">{fmtMoney(Number(tenant.monthly_amount || 0), tenant.currency)}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-sm text-muted-foreground">Seats used</span>
            <span className="font-medium">
              {seatsUsed ?? "—"} / {tenant.seat_limit} {seatsUsed != null && <span className="text-xs text-muted-foreground">({seatPct}%)</span>}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-sm text-muted-foreground">Next renewal</span>
            <span className="font-medium">{fmtDate(tenant.next_renewal)}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <span className="text-sm text-muted-foreground">Payment method</span>
            <span className="font-medium">
              {/* payment_method column from tenants; fall back gracefully */}
              {(tenant as unknown as { payment_method?: string | null }).payment_method || "Not configured"}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Invoice history</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
          ) : invoices.length === 0 ? (
            <p className="rounded-md border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              No invoices yet. Your first invoice will appear here after the next billing cycle.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Issued</TableHead>
                    <TableHead className="text-right">Download</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {fmtDate(inv.period_start)} – {fmtDate(inv.period_end)}
                      </TableCell>
                      <TableCell>{fmtMoney(Number(inv.amount), inv.currency)}</TableCell>
                      <TableCell>
                        <Badge variant={inv.status === "paid" ? "default" : inv.status === "failed" ? "destructive" : "secondary"} className="capitalize">
                          {inv.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{fmtDate(inv.issued_at)}</TableCell>
                      <TableCell className="text-right">
                        {inv.pdf_url ? (
                          <Button asChild size="sm" variant="ghost">
                            <a href={inv.pdf_url} target="_blank" rel="noreferrer"><Download className="h-4 w-4" /></a>
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
