import { useEffect, useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DollarSign, Search, Download, TrendingUp, CreditCard, CheckCircle2, Clock, XCircle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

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
};

const AdminPayments = () => {
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");

  useEffect(() => {
    const fetch = async () => {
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
    fetch();
  }, []);

  const filtered = useMemo(() => {
    return purchases.filter((p) => {
      const matchSearch = !search ||
        (p.user_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.course_title || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.payment_reference || "").toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || p.status === statusFilter;
      const matchMethod = methodFilter === "all" || p.payment_method === methodFilter;
      return matchSearch && matchStatus && matchMethod;
    });
  }, [purchases, search, statusFilter, methodFilter]);

  const totalRevenue = purchases.filter((p) => p.status === "completed").reduce((s, p) => s + p.amount, 0);
  const pendingRevenue = purchases.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  const completedCount = purchases.filter((p) => p.status === "completed").length;

  const stats = [
    { label: "Total Revenue", value: `KES ${totalRevenue.toLocaleString()}`, icon: DollarSign, bg: "bg-success/10", color: "text-success" },
    { label: "Pending", value: `KES ${pendingRevenue.toLocaleString()}`, icon: Clock, bg: "bg-warning/10", color: "text-warning" },
    { label: "Completed", value: String(completedCount), icon: CheckCircle2, bg: "bg-info/10", color: "text-info" },
    { label: "Total Transactions", value: String(purchases.length), icon: CreditCard, bg: "bg-primary/10", color: "text-primary" },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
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
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.bg}`}>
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
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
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
                      <td className="p-4 text-muted-foreground text-xs font-mono">{p.payment_reference || "—"}</td>
                      <td className="p-4">
                        <Badge className={sc.className}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {p.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-muted-foreground text-xs">{new Date(p.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No transactions found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPayments;
