import { ChevronRight, Newspaper } from "lucide-react";

const newsItems = [
  { title: "Platform Updates", date: "04/10/2026", excerpt: "New features have been added to improve your learning experience..." },
  { title: "Upcoming Maintenance", date: "04/08/2026", excerpt: "Scheduled maintenance window on April 20th from 2-4 AM..." },
  { title: "New Courses Available", date: "04/02/2026", excerpt: "Check out our latest additions to the course catalog including..." },
  { title: "Community Guidelines", date: "03/28/2026", excerpt: "Updated community guidelines are now in effect for all students..." },
];

const NewsFeed = () => (
  <div className="rounded-xl border border-border bg-card shadow-sm">
    <div className="flex items-center justify-between px-4 pt-4 pb-2">
      <h3 className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
        <Newspaper className="h-3.5 w-3.5" />
        News
      </h3>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
    </div>
    <div className="divide-y divide-border max-h-[260px] overflow-y-auto">
      {newsItems.map((n) => (
        <div key={n.title} className="px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-foreground line-clamp-1">{n.title}</p>
            <span className="text-[10px] text-muted-foreground whitespace-nowrap">{n.date}</span>
          </div>
          <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">{n.excerpt}</p>
        </div>
      ))}
    </div>
  </div>
);

export default NewsFeed;
