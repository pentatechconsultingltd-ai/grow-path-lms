import { CalendarDays, ChevronRight } from "@/components/icons";

const appointments = [
  { title: "Q&A Session – Student Support", datetime: "04/16/2026, 04:00 PM" },
  { title: "Intensive Live Session: Study Methods", datetime: "04/16/2026, 06:00 PM" },
  { title: "Career Workshop", datetime: "04/18/2026, 10:00 AM" },
  { title: "Exam Preparation Webinar", datetime: "04/20/2026, 02:00 PM" },
];

const Appointments = () => (
  <div className="w-full max-w-[280px]">
    <div className="flex items-center justify-between pb-2 mb-1 border-b border-border/60">
      <h3 className="text-[10px] font-medium uppercase tracking-widest text-primary/70 flex items-center gap-1.5">
        <CalendarDays className="h-3.5 w-3.5" />
        Appointments
      </h3>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
    </div>
    <div className="divide-y divide-border/60 max-h-[260px] overflow-y-auto">
      {appointments.map((a) => (
        <div key={a.title} className="flex items-start justify-between gap-2 py-2.5 hover:bg-muted/40 cursor-pointer transition-colors -mx-2 px-2 rounded">
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground/90 line-clamp-1">{a.title}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">{a.datetime}</p>
          </div>
          <button className="text-[10px] font-medium text-primary hover:underline shrink-0 mt-0.5">
            Join
          </button>
        </div>
      ))}
    </div>
  </div>
);

export default Appointments;
