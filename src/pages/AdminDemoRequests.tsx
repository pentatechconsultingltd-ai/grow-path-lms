import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Mail,
  Phone,
  Search,
  Send,
  TrendingUp,
  XCircle,
} from "@/components/icons";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

import {
  DemoRequest,
  DemoRequestStatus,
  DemoUserType,
  STATUS_LABEL,
  USER_TYPE_LABEL,
  getAllDemoRequests,
  updateRequestStatus,
} from "@/lib/demoRequests";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: DemoRequestStatus[] = [
  "pending",
  "contacted",
  "scheduled",
  "completed",
  "rejected",
];

const USER_TYPE_OPTIONS: DemoUserType[] = [
  "institution",
  "ngo",
  "corporate",
  "individual",
];

const userTypeAccent: Record<DemoUserType, string> = {
  institution: "bg-blue-100 text-blue-700 border-blue-200",
  ngo: "bg-emerald-100 text-emerald-700 border-emerald-200",
  corporate: "bg-slate-200 text-slate-800 border-slate-300",
  individual: "bg-purple-100 text-purple-700 border-purple-200",
};

const statusAccent: Record<DemoRequestStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  contacted: "bg-sky-100 text-sky-800 border-sky-200",
  scheduled: "bg-indigo-100 text-indigo-800 border-indigo-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-100 text-rose-800 border-rose-200",
};

const PAGE_SIZE = 10;

const AdminDemoRequests = () => {
  const [rows, setRows] = useState<DemoRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<DemoRequest | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getAllDemoRequests();
      setRows(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (typeFilter !== "all" && r.user_type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.organization_name?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, search, statusFilter, typeFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, typeFilter]);

  const metrics = useMemo(() => {
    const total = rows.length;
    const pending = rows.filter((r) => r.status === "pending").length;
    const scheduled = rows.filter((r) => r.status === "scheduled").length;
    const completed = rows.filter((r) => r.status === "completed").length;
    const conversion = total ? Math.round((completed / total) * 100) : 0;
    return { total, pending, scheduled, conversion };
  }, [rows]);

  const handleStatusChange = async (
    id: string,
    status: DemoRequestStatus,
  ) => {
    try {
      await updateRequestStatus(id, status);
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
      if (active?.id === id) setActive({ ...active, status });
      toast.success(`Marked as ${STATUS_LABEL[status].toLowerCase()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Demo Requests</h1>
        <p className="text-muted-foreground">
          Manage incoming demo and sales inquiries from the For Business pages.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Requests"
          value={metrics.total}
          icon={<Send className="h-5 w-5" />}
          accent="bg-blue-50 text-blue-600"
        />
        <MetricCard
          label="Pending"
          value={metrics.pending}
          icon={<Clock className="h-5 w-5" />}
          accent="bg-amber-50 text-amber-600"
        />
        <MetricCard
          label="Scheduled Demos"
          value={metrics.scheduled}
          icon={<Calendar className="h-5 w-5" />}
          accent="bg-indigo-50 text-indigo-600"
        />
        <MetricCard
          label="Conversion Rate"
          value={`${metrics.conversion}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" /> Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name, email, org…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="User type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All user types</SelectItem>
              {USER_TYPE_OPTIONS.map((t) => (
                <SelectItem key={t} value={t}>
                  {USER_TYPE_LABEL[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setTypeFilter("all");
            }}
          >
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>User Type</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Preferred Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : pageRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-12 text-center text-muted-foreground"
                  >
                    No demo requests match these filters.
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.email}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("border", userTypeAccent[r.user_type])}
                      >
                        {USER_TYPE_LABEL[r.user_type]}
                      </Badge>
                    </TableCell>
                    <TableCell>{r.organization_name ?? "—"}</TableCell>
                    <TableCell>
                      {r.preferred_demo_date
                        ? format(new Date(r.preferred_demo_date), "PP")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={r.status}
                        onValueChange={(v) =>
                          handleStatusChange(r.id, v as DemoRequestStatus)
                        }
                      >
                        <SelectTrigger
                          className={cn(
                            "h-8 w-36 border",
                            statusAccent[r.status],
                          )}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((s) => (
                            <SelectItem key={s} value={s}>
                              {STATUS_LABEL[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setActive(r)}
                      >
                        <Eye className="mr-1 h-4 w-4" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {!loading && filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Detail modal */}
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {active.full_name}
                  <Badge
                    variant="outline"
                    className={cn("border ml-2", userTypeAccent[active.user_type])}
                  >
                    {USER_TYPE_LABEL[active.user_type]}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  Submitted {format(new Date(active.created_at), "PPp")}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-2">
                <DetailRow icon={<Mail className="h-4 w-4" />} label="Email" value={active.email} />
                <DetailRow icon={<Phone className="h-4 w-4" />} label="Phone" value={active.phone} />
                <DetailRow label="Country" value={active.country} />
                <DetailRow label="Organization" value={active.organization_name ?? "—"} />
                <DetailRow
                  label="Preferred contact"
                  value={active.contact_method.charAt(0).toUpperCase() + active.contact_method.slice(1)}
                />
                <DetailRow
                  label="Preferred date"
                  value={
                    active.preferred_demo_date
                      ? format(new Date(active.preferred_demo_date), "PPP")
                      : "—"
                  }
                />
              </div>

              {Object.keys(active.extra_details ?? {}).length > 0 && (
                <div className="rounded-md border bg-muted/30 p-4">
                  <h4 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Additional details
                  </h4>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    {Object.entries(active.extra_details ?? {}).map(([k, v]) => (
                      <div key={k} className="text-sm">
                        <dt className="text-muted-foreground">{prettyKey(k)}</dt>
                        <dd className="font-medium">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {active.message && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Message
                  </h4>
                  <p className="rounded-md border bg-card p-4 text-sm whitespace-pre-wrap">
                    {active.message}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <span className="text-sm text-muted-foreground">Update status:</span>
                <Select
                  value={active.status}
                  onValueChange={(v) =>
                    handleStatusChange(active.id, v as DemoRequestStatus)
                  }
                >
                  <SelectTrigger
                    className={cn(
                      "h-9 w-44 border",
                      statusAccent[active.status],
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusChange(active.id, "rejected")}
                  >
                    <XCircle className="mr-1 h-4 w-4" /> Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleStatusChange(active.id, "completed")}
                  >
                    <CheckCircle2 className="mr-1 h-4 w-4" /> Mark complete
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const MetricCard = ({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent: string;
}) => (
  <Card>
    <CardContent className="flex items-center gap-4 p-5">
      <div className={cn("flex h-11 w-11 items-center justify-center rounded-md", accent)}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </CardContent>
  </Card>
);

const DetailRow = ({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) => (
  <div className="rounded-md border bg-card p-3">
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {icon}
      {label}
    </div>
    <div className="mt-1 text-sm font-medium break-words">{value}</div>
  </div>
);

const prettyKey = (k: string) =>
  k
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default AdminDemoRequests;
