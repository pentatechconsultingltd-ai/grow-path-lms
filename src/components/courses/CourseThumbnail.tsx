interface Props {
  title: string;
  category?: string | null;
  thumbnailUrl?: string | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  "Cloud Computing": "bg-primary/10 text-primary",
  "Web Development": "bg-success/10 text-success",
  "Mobile Development": "bg-info/10 text-info",
  "Data Science": "bg-info/10 text-info",
  "Machine Learning": "bg-info/10 text-info",
  Design: "bg-pink-100 text-pink-700 dark:bg-pink-500/10 dark:text-pink-300",
  Business: "bg-warning/10 text-warning",
  Marketing: "bg-warning/10 text-warning",
  "Health & Fitness": "bg-success/10 text-success",
  Photography: "bg-muted text-muted-foreground",
  Music: "bg-muted text-muted-foreground",
};

const initials = (s: string) => (s || "?").trim().slice(0, 2).toUpperCase();

const CourseThumbnail = ({ title, category, thumbnailUrl }: Props) => {
  if (thumbnailUrl) {
    return (
      <img
        src={thumbnailUrl}
        alt={title}
        className="h-10 w-10 shrink-0 rounded-lg object-cover"
      />
    );
  }
  const cls = CATEGORY_COLORS[category || ""] || "bg-muted text-muted-foreground";
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${cls} text-xs font-semibold`}>
      {initials(title)}
    </div>
  );
};

export default CourseThumbnail;
