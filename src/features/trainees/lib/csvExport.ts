export function exportTraineesCsv(rows: Array<Record<string, any>>, filename = "trainees.csv") {
  if (!rows.length) return;
  const headers = ["Name", "Email", "Cohort", "Status", "Completion %", "Last Active", "Certificates"];
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      [r.name, r.email, r.cohort, r.status, r.completion, r.lastActive, r.certificates]
        .map((v) => `"${(v ?? "").toString().replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
