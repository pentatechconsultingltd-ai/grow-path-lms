import { useEffect, useState, useMemo } from "react";
import { logAudit } from "@/lib/auditLog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  DollarSign, Search, Download, CreditCard, CheckCircle2, Clock, XCircle, RefreshCw, MoreHorizontal, ChevronLeft, ChevronRight,
} from "@/components/icons";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/skeletons";

interface PurchaseRow {
  id: string;
  user_id: string;
  course_id: string;
  amount: number;
  status: string;
  payment_method: string;
  payment_reference: string | null;
  created_at: string;
  completed_at: string | null;
  user_name?: string;
  course_title?: string;
}

const statusConfig: Record<string, { icon: React.ElementType; className: string }> = {
  completed: { icon: CheckCircle2, className: "bg-success/10 text-success border-0" },
  pending: { icon: Clock, className: "bg-warning/10 text-warning border-0" },
  failed: { icon: XCircle, className: "bg-destructive/10 text-destructive border-0" },
  refunded: { icon: RefreshCw, className: "bg-muted text-muted-foreground border-0" },
};

const PAGE_SIZE = 15;

const AdminPayments = () => {
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  // Action dialog
  const [actionTarget, setActionTarget] = useState<PurchaseRow | null>(null);
  const [actionType, setActionType] = useState<"verify" | "refund" | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchPurchases();
  }, []);

  const fetchPurchases = async () => {
    const { data } = await supabase
      .from("purchases")
      .select("*")
      .order("created_at", { ascending: false });

    if (!data) { setLoading(false); return; }

    const userIds = [...new Set(data.map((p) => p.user_id))];
    const courseIds = [...new Set(data.map((p) => p.course_id))];

    const [{ data: profiles }, { data: courses }] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name").in("user_id", userIds),
      supabase.from("courses").select("id, title").in("id", courseIds),
    ]);

    const nameMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p.full_name || "Unknown"]));
    const courseMap = Object.fromEntries((courses || []).map((c) => [c.id, c.title]));

    setPurchases(data.map((p) => ({
      ...p,
      user_name: nameMap[p.user_id] || "Unknown",
      course_title: courseMap[p.course_id] || "Unknown",
    })));
    setLoading(false);
  };

  const filtered = useMemo(() => {
    return purchases.filter((p) => {
      const matchSearch = !search ||
        (p.user_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.course_title || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.payment_reference || "").toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || p.status === statusFilter;
      const matchMethod = methodFilter === "all" || p.payment_method === methodFilter;
      const matchDateFrom = !dateFrom || new Date(p.created_at) >= new Date(dateFrom);
      const matchDateTo = !dateTo || new Date(p.created_at) <= new Date(dateTo + "T23:59:59");
      return matchSearch && matchStatus && matchMethod && matchDateFrom && matchDateTo;
    });
  }, [purchases, search, statusFilter, methodFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, statusFilter, methodFilter, dateFrom, dateTo]);

  const totalRevenue = purchases.filter((p) => p.status === "completed").reduce((s, p) => s + p.amount, 0);
  const pendingRevenue = purchases.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  const completedCount = purchases.filter((p) => p.status === "completed").length;

  const stats = [
    { label: "Total Revenue", value: `KES ${totalRevenue.toLocaleString()}`, icon: DollarSign, bg: "bg-success/10", color: "text-success" },
    { label: "Pending", value: `KES ${pendingRevenue.toLocaleString()}`, icon: Clock, bg: "bg-warning/10", color: "text-warning" },
    { label: "Completed", value: String(completedCount), icon: CheckCircle2, bg: "bg-info/10", color: "text-info" },
    { label: "Total Transactions", value: String(purchases.length), icon: CreditCard, bg: "bg-primary/10", color: "text-primary" },
  ];

  const handleAction = async () => {
    if (!actionTarget || !actionType) return;
    setActionLoading(true);

    if (actionType === "verify") {
      const { error } = await supabase.from("purchases").update({
        status: "completed",
        completed_at: new Date().toISOString(),
      }).eq("id", actionTarget.id);

      if (!error) {
        // Also create enrollment
        await supabase.from("enrollments").upsert({
          user_id: actionTarget.user_id,
          course_id: actionTarget.course_id,
        }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
        logAudit("payment.recorded", { targetType: "purchase", targetId: actionTarget.id, targetLabel: `$${actionTarget.amount}`, metadata: { action: "verified", user_id: actionTarget.user_id, course_id: actionTarget.course_id } });
        toast({ title: "Payment verified and course access granted" });
      } else {
        toast({ title: "Error", description: error.message, variant: "destructive" });
      }
    } else if (actionType === "refund") {
      const { error } = await supabase.from("purchases").update({
        status: "refunded",
      }).eq("id", actionTarget.id);

      if (!error) {
        toast({ title: "Payment marked as refunded" });
      } else {
        toast({ title: "Error", description: error.message, variant: "destructive" });
      }
    }

    setActionLoading(false);
    setActionTarget(null);
    setActionType(null);
    fetchPurchases();
  };

  if (loading) {
    return (
      <PageLoading />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-sm text-muted-foreground">Manage all platform transactions</p>
        </div>
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-1" /> Export
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                <p className="mt-1 text-xl font-bold">{s.value}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-md ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by user, course, or reference..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
        <Select value={methodFilter} onValueChange={setMethodFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Methods</SelectItem>
            <SelectItem value="mpesa">M-Pesa</SelectItem>
            <SelectItem value="card">Card</SelectItem>
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-40" placeholder="From" />
        <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-40" placeholder="To" />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">User</th>
                  <th className="p-4 font-medium text-muted-foreground">Course</th>
                  <th className="p-4 font-medium text-muted-foreground">Amount</th>
                  <th className="p-4 font-medium text-muted-foreground">Method</th>
                  <th className="p-4 font-medium text-muted-foreground">Reference</th>
                  <th className="p-4 font-medium text-muted-foreground">Status</th>
                  <th className="p-4 font-medium text-muted-foreground">Date</th>
                  <th className="p-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((p) => {
                  const sc = statusConfig[p.status] || statusConfig.pending;
                  const StatusIcon = sc.icon;
                  return (
                    <tr key={p.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                      <td className="p-4 font-medium">{p.user_name}</td>
                      <td className="p-4 text-muted-foreground truncate max-w-[200px]">{p.course_title}</td>
                      <td className="p-4 font-medium">KES {p.amount.toLocaleString()}</td>
                      <td className="p-4">
                        <Badge variant="outline" className="capitalize">{p.payment_method}</Badge>
                      </td>
                      <td className="p-4 text-muted-foreground text-xs font-mono">{p.payment_reference || " "}</td>
                      <td className="p-4">
                        <Badge className={sc.className}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {p.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-muted-foreground text-xs">{new Date(p.created_at).toLocaleDateString()}</td>
                      <td className="p-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {p.status === "pending" && (
                              <DropdownMenuItem onClick={() => { setActionTarget(p); setActionType("verify"); }}>
                                <CheckCircle2 className="h-4 w-4 mr-2 text-success" /> Verify Payment
                              </DropdownMenuItem>
                            )}
                            {(p.status === "completed" || p.status === "pending") && (
                              <DropdownMenuItem onClick={() => { setActionTarget(p); setActionType("refund"); }}>
                                <RefreshCw className="h-4 w-4 mr-2 text-warning" /> Refund
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
                {paginated.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No transactions found</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border p-4">
              <p className="text-xs text-muted-foreground">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-3 text-sm">{page} / {totalPages}</span>
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Confirmation Dialog */}
      <Dialog open={!!actionTarget && !!actionType} onOpenChange={() => { setActionTarget(null); setActionType(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "verify" ? "Verify Payment" : "Refund Payment"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {actionType === "verify"
              ? `Verify payment of KES ${actionTarget?.amount.toLocaleString()} from ${actionTarget?.user_name}? This will grant course access.`
              : `Mark payment of KES ${actionTarget?.amount.toLocaleString()} from ${actionTarget?.user_name} as refunded?`}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setActionTarget(null); setActionType(null); }}>Cancel</Button>
            <Button
              onClick={handleAction}
              disabled={actionLoading}
              variant={actionType === "refund" ? "destructive" : "default"}
            >
              {actionLoading ? "Processing..." : actionType === "verify" ? "Verify" : "Refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPayments;
