/**
 * In-app QA test catalogue (route: /qa).
 *
 * Standalone page (no auth, no app layout) so QA can reach it directly.
 * Lists every test case from src/data/testCases.ts, lets the tester filter,
 * search, set a status + note per case, and export results to CSV.
 * Status/notes persist in localStorage so a session survives reloads.
 */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  TEST_CASES,
  MODULES,
  TYPES,
  PRIORITIES,
  type TestCase,
} from "@/data/testCases";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUSES = ["Not Run", "Pass", "Fail", "Blocked", "N/A"] as const;
type Status = (typeof STATUSES)[number];

interface Result {
  status: Status;
  note: string;
}
type Results = Record<string, Result>;

const STORAGE_KEY = "lms.qa.results.v1";

const loadResults = (): Results => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as Results;
  } catch {
    return {};
  }
};

const statusClasses: Record<Status, string> = {
  "Not Run": "bg-muted text-muted-foreground",
  Pass: "bg-green-500/15 text-green-600 dark:text-green-400",
  Fail: "bg-red-500/15 text-red-600 dark:text-red-400",
  Blocked: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  "N/A": "bg-slate-500/15 text-slate-600 dark:text-slate-400",
};

const priorityClasses: Record<string, string> = {
  Critical: "bg-red-500/15 text-red-600 dark:text-red-400",
  High: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  Medium: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  Low: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
};

const ALL = "all";

const TestCatalog = () => {
  const [results, setResults] = useState<Results>(loadResults);
  const [search, setSearch] = useState("");
  const [module, setModule] = useState<string>(ALL);
  const [type, setType] = useState<string>(ALL);
  const [priority, setPriority] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);

  const persist = (next: Results) => {
    setResults(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  };

  const statusOf = (id: string): Status => results[id]?.status ?? "Not Run";

  const setCaseStatus = (id: string, s: Status) =>
    persist({ ...results, [id]: { status: s, note: results[id]?.note ?? "" } });

  const setCaseNote = (id: string, note: string) =>
    persist({ ...results, [id]: { status: statusOf(id), note } });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TEST_CASES.filter((t) => {
      if (module !== ALL && t.module !== module) return false;
      if (type !== ALL && t.type !== type) return false;
      if (priority !== ALL && t.priority !== priority) return false;
      if (status !== ALL && statusOf(t.id) !== status) return false;
      if (q && !`${t.id} ${t.title} ${t.expected} ${t.module}`.toLowerCase().includes(q))
        return false;
      return true;
    });
    // statusOf depends on results; include it so status filter recomputes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, module, type, priority, status, results]);

  const counts = useMemo(() => {
    const c: Record<Status, number> = {
      "Not Run": 0,
      Pass: 0,
      Fail: 0,
      Blocked: 0,
      "N/A": 0,
    };
    TEST_CASES.forEach((t) => {
      c[statusOf(t.id)]++;
    });
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results]);

  const total = TEST_CASES.length;
  const executed = total - counts["Not Run"];
  const pct = Math.round((executed / total) * 100);

  const resetAll = () => {
    if (confirm("Clear all recorded statuses and notes?")) persist({});
  };

  const exportCsv = () => {
    const esc = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
    const header = [
      "Test ID",
      "Module",
      "Type",
      "Priority",
      "Title",
      "Expected Result",
      "Status",
      "Note",
    ];
    const lines = TEST_CASES.map((t) =>
      [
        t.id,
        t.module,
        t.type,
        t.priority,
        t.title,
        t.expected,
        statusOf(t.id),
        results[t.id]?.note ?? "",
      ]
        .map(esc)
        .join(","),
    );
    const blob = new Blob([[header.map(esc).join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qa-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearch("");
    setModule(ALL);
    setType(ALL);
    setPriority(ALL);
    setStatus(ALL);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">QA Test Catalogue</h1>
            <p className="text-sm text-muted-foreground">
              {total} test cases across {MODULES.length} modules. Statuses save to this
              browser.{" "}
              <Link to="/" className="underline">
                Back to app
              </Link>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportCsv}
              className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Export results CSV
            </button>
            <a
              href="/TEST_CASES.csv"
              download="TEST_CASES.csv"
              className="inline-flex items-center rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
            >
              Download TEST_CASES.csv
            </a>
            <button
              onClick={resetAll}
              className="inline-flex items-center rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
            >
              Reset results
            </button>
          </div>
        </div>

        {/* Summary */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {STATUSES.map((s) => (
                <Badge key={s} variant="outline" className={statusClasses[s]}>
                  {s}: {counts[s]}
                </Badge>
              ))}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  Executed {executed}/{total}
                </span>
                <span>{pct}%</span>
              </div>
              <Progress value={pct} />
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            placeholder="Search id, title, expected…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lg:col-span-2"
          />
          <Select value={module} onValueChange={setModule}>
            <SelectTrigger><SelectValue placeholder="Module" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All modules</SelectItem>
              {MODULES.map((m) => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All types</SelectItem>
              {TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All priorities</SelectItem>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Showing {filtered.length} of {total}</span>
          <button onClick={resetFilters} className="underline">
            Clear filters
          </button>
        </div>

        {/* Table */}
        <div className="rounded-md border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[90px]">ID</TableHead>
                <TableHead className="min-w-[160px]">Module</TableHead>
                <TableHead className="min-w-[220px]">Title</TableHead>
                <TableHead className="min-w-[280px]">Expected result</TableHead>
                <TableHead className="w-[80px]">Type</TableHead>
                <TableHead className="w-[90px]">Priority</TableHead>
                <TableHead className="w-[140px]">Status</TableHead>
                <TableHead className="min-w-[200px]">Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t: TestCase) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs">{t.id}</TableCell>
                  <TableCell className="text-sm">{t.module}</TableCell>
                  <TableCell className="text-sm font-medium">{t.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{t.expected}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{t.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${priorityClasses[t.priority]}`}>
                      {t.priority}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select value={statusOf(t.id)} onValueChange={(v) => setCaseStatus(t.id, v as Status)}>
                      <SelectTrigger className={`h-8 text-xs ${statusClasses[statusOf(t.id)]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      value={results[t.id]?.note ?? ""}
                      onChange={(e) => setCaseNote(t.id, e.target.value)}
                      placeholder="Add note…"
                      className="h-8 text-xs"
                    />
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">
                    No test cases match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </main>
  );
};

export default TestCatalog;
