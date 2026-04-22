import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  RecentSearch,
  clearRecentSearches,
  getLastQuery,
  getRecentSearches,
} from "@/lib/searchService";

interface SearchBarProps {
  variant?: "light" | "dark";
  className?: string;
  placeholder?: string;
  onSubmitOverride?: (query: string) => void;
  autoFillLast?: boolean;
}

const SearchBar = ({
  variant = "light",
  className,
  placeholder = "Search courses...",
  onSubmitOverride,
  autoFillLast = true,
}: SearchBarProps) => {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Auto-fill with last query
  useEffect(() => {
    if (autoFillLast) {
      const last = getLastQuery();
      if (last?.query) setValue(last.query);
    }
    setRecent(getRecentSearches());
  }, [autoFillLast]);

  // Refresh recent list when dropdown opens
  useEffect(() => {
    if (open) setRecent(getRecentSearches());
  }, [open]);

  // Click outside to close
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const submit = (q: string) => {
    const trimmed = q.trim();
    setOpen(false);
    if (onSubmitOverride) {
      onSubmitOverride(trimmed);
      return;
    }
    navigate(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : "/courses");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(value);
  };

  const handleClear = () => {
    setValue("");
  };

  const isDark = variant === "dark";

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      <form onSubmit={handleSubmit}>
        <Search
          className={cn(
            "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none",
            isDark ? "text-primary-foreground/60" : "text-muted-foreground"
          )}
        />
        <Input
          type="search"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className={cn(
            "h-9 pl-9 pr-9 rounded-full",
            isDark
              ? "bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/60 focus-visible:ring-accent"
              : "bg-muted/50 border-border focus-visible:ring-primary"
          )}
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5",
              isDark
                ? "text-primary-foreground/60 hover:text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {open && recent.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-border">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recent searches
            </span>
            <button
              type="button"
              onClick={() => {
                clearRecentSearches();
                setRecent([]);
              }}
              className="text-[11px] text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
          <ul className="max-h-64 overflow-y-auto py-1">
            {recent.map((r) => (
              <li key={`${r.query}-${r.ts}`}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setValue(r.query);
                    submit(r.query);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted text-left"
                >
                  <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{r.query}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
