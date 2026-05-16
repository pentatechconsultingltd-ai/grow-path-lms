import { ChevronRight, Newspaper } from "@/components/icons";

const newsItems = [
  { title: "Platform Updates", date: "04/10/2026", excerpt: "New features have been added to improve your learning experience..." },
  { title: "Upcoming Maintenance", date: "04/08/2026", excerpt: "Scheduled maintenance window on April 20th from 2-4 AM..." },
  { title: "New Courses Available", date: "04/02/2026", excerpt: "Check out our latest additions to the course catalog including..." },
  { title: "Community Guidelines", date: "03/28/2026", excerpt: "Updated community guidelines are now in effect for all students..." },
];

const NewsFeed = () => (
  <div className="w-full max-w-[280px]">
    <div className="flex items-center justify-between pb-2 mb-1 border-b border-border/60">
      <h3 className="text-[10px] font-medium uppercase tracking-widest text-primary/70 flex items-center gap-1.5">
        <Newspaper className="h-3.5 w-3.5" />
        News
      </h3>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
    </div>
    <div className="divide-y divide-border/60 max-h-[260px] overflow-y-auto">
      {newsItems.map((n) => (
        <div key={n.title} className="py-2.5 hover:bg-muted/40 cursor-pointer transition-colors -mx-2 px-2 rounded">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-foreground/90 line-clamp-1">{n.title}</p>
            <span className="text-[10px] text-muted-foreground whitespace-nowrap tabular-nums">{n.date}</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default NewsFeed;
