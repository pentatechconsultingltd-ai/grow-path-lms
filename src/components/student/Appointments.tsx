import { CalendarDays, ChevronRight } from "lucide-react";

const appointments = [
  { title: "Q&A Session – Student Support", datetime: "04/16/2026, 04:00 PM" },
  { title: "Intensive Live Session: Study Methods", datetime: "04/16/2026, 06:00 PM" },
  { title: "Career Workshop", datetime: "04/18/2026, 10:00 AM" },
  { title: "Exam Preparation Webinar", datetime: "04/20/2026, 02:00 PM" },
];

const Appointments = () => (
  <div className="rounded-xl border border-border bg-card shadow-sm">
    <div className="flex items-center justify-between px-4 pt-4 pb-2">
      <h3 className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
        <CalendarDays className="h-3.5 w-3.5" />
        Appointments
      </h3>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
    </div>
    <div className="divide-y divide-border max-h-[260px] overflow-y-auto">
      {appointments.map((a) => (
        <div key={a.title} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors">
          <CalendarDays className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
          <div>
            <p className="text-xs font-medium text-foreground line-clamp-2">{a.title}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{a.datetime}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default Appointments;
