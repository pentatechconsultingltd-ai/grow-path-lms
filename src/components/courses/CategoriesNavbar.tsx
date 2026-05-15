import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Menu, X } from "lucide-react";
import { categories } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

interface SubCategory {
  name: string;
  topics: string[];
}

// Curated subcategories — used as fallback if no real course data
const SUBCATEGORIES: Record<string, SubCategory[]> = {
  Development: [
    { name: "Web Development", topics: ["JavaScript", "React", "Node.js", "TypeScript", "Next.js", "HTML & CSS"] },
    { name: "Mobile Development", topics: ["React Native", "Flutter", "Swift", "Kotlin"] },
    { name: "Programming Languages", topics: ["Python", "Java", "C++", "Go", "Rust"] },
    { name: "Game Development", topics: ["Unity", "Unreal Engine", "C#"] },
  ],
  Design: [
    { name: "Graphic Design", topics: ["Photoshop", "Illustrator", "Logo Design", "Branding"] },
    { name: "UI/UX Design", topics: ["Figma", "Adobe XD", "Prototyping", "Design Systems"] },
    { name: "3D & Animation", topics: ["Blender", "Maya", "Motion Graphics"] },
  ],
  Business: [
    { name: "Entrepreneurship", topics: ["Startups", "Fundraising", "MVP"] },
    { name: "Management", topics: ["Leadership", "Project Management", "Agile", "Scrum"] },
    { name: "Sales", topics: ["B2B Sales", "Negotiation", "CRM"] },
  ],
  "Data Science": [
    { name: "Machine Learning", topics: ["Deep Learning", "TensorFlow", "PyTorch", "NLP"] },
    { name: "Data Analysis", topics: ["Pandas", "NumPy", "Power BI", "Tableau"] },
    { name: "AI", topics: ["LLMs", "Generative AI", "Prompt Engineering"] },
  ],
  Marketing: [
    { name: "Digital Marketing", topics: ["SEO", "Google Ads", "Content Marketing"] },
    { name: "Social Media", topics: ["Instagram", "TikTok", "LinkedIn"] },
    { name: "Email Marketing", topics: ["Mailchimp", "Newsletters", "Automation"] },
  ],
  Health: [
    { name: "Fitness", topics: ["Yoga", "Strength Training", "Pilates"] },
    { name: "Nutrition", topics: ["Meal Planning", "Sports Nutrition"] },
    { name: "Mental Health", topics: ["Mindfulness", "Meditation"] },
  ],
  Languages: [
    { name: "English", topics: ["Business English", "IELTS", "TOEFL"] },
    { name: "Spanish", topics: ["Beginner Spanish", "Conversational Spanish"] },
    { name: "Other", topics: ["Mandarin", "German", "Japanese", "French"] },
  ],
  Finance: [
    { name: "Accounting", topics: ["QuickBooks", "Xero", "Bookkeeping"] },
    { name: "Investing", topics: ["Stocks", "Forex", "Crypto", "Options"] },
    { name: "Compliance", topics: ["AML", "Fraud Analytics", "SOX"] },
  ],
};

// Common stop-words to skip when extracting topics from titles
const STOP = new Set([
  "the", "and", "for", "with", "from", "your", "you", "course", "courses",
  "complete", "introduction", "intro", "guide", "learn", "learning", "masterclass",
  "beginners", "beginner", "advanced", "basics", "basic", "essential", "essentials",
  "fundamentals", "ultimate", "step", "by", "to", "of", "in", "on", "an", "a",
  "how", "all", "one", "new", "real", "world", "training", "bootcamp", "build",
  "from", "scratch", "level", "up", "fast", "track", "professional", "certification",
]);

interface Props {
  active?: string;
  onSelect?: (category: string) => void;
}

const CategoriesNavbar = ({ active, onSelect }: Props) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [activeSub, setActiveSub] = useState(0);
  const [focusIndex, setFocusIndex] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCat, setMobileCat] = useState<string | null>(null);
  const [dynamicTopics, setDynamicTopics] = useState<Record<string, string[]>>({});
  const [dbCategories, setDbCategories] = useState<Set<string>>(new Set());

  const navRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeTimer = useRef<number | null>(null);

  // Fetch real course titles to derive dynamic popular topics per category
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("courses")
        .select("category, title")
        .eq("status", "published")
        .limit(500);
      if (cancelled || !data) return;
      const byCat: Record<string, Record<string, number>> = {};
      const catSet = new Set<string>();
      for (const row of data) {
        const cat = (row as any).category as string | null;
        const title = (row as any).title as string | null;
        if (!cat) continue;
        catSet.add(cat);
        if (!title) continue;
        const tokens = title
          .split(/[\s\-:|,/()]+/)
          .map((t) => t.trim())
          .filter((t) => t.length > 2 && !STOP.has(t.toLowerCase()) && !/^\d+$/.test(t));
        byCat[cat] ??= {};
        for (const tok of tokens) {
          const key = tok.length <= 3 ? tok.toUpperCase() : tok[0].toUpperCase() + tok.slice(1);
          byCat[cat][key] = (byCat[cat][key] || 0) + 1;
        }
      }
      const top: Record<string, string[]> = {};
      for (const [cat, freq] of Object.entries(byCat)) {
        top[cat] = Object.entries(freq)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([k]) => k);
      }
      setDynamicTopics(top);
      setDbCategories(catSet);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute subcategories for a category, merging dynamic + curated topics
  const getSubs = (catName: string): SubCategory[] => {
    const curated = SUBCATEGORIES[catName] || [];
    const dyn = dynamicTopics[catName] || [];
    if (dyn.length === 0) return curated;
    const popular: SubCategory = { name: "Popular in this category", topics: dyn };
    return [popular, ...curated];
  };

  const closeMenu = () => {
    setOpen(null);
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  // Auto-close on scroll & outside click
  useEffect(() => {
    if (!open) return;
    const onScroll = () => closeMenu();
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) closeMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        buttonRefs.current[focusIndex]?.focus();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, focusIndex]);

  const handleEnter = (name: string) => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOpen(name);
    setActiveSub(0);
  };
  const handleLeave = () => {
    closeTimer.current = window.setTimeout(() => setOpen(null), 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number, catName: string) => {
    const len = displayedCategories.length || categories.length;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (idx + 1) % len;
      setFocusIndex(next);
      buttonRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (idx - 1 + len) % len;
      setFocusIndex(prev);
      buttonRefs.current[prev]?.focus();
    } else if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleEnter(catName);
    }
  };

  const goToTopic = (catName: string, topic: string) => {
    const params = new URLSearchParams();
    params.set("q", topic);
    params.set("category", catName);
    params.set("topic", topic);
    onSelect?.(catName);
    navigate(`/courses?${params.toString()}`);
    closeMenu();
    setMobileOpen(false);
  };

  // Build displayed list: only categories that have at least one published course.
  // Reuse static `categories` entries (id/icon) when names match; otherwise synthesize.
  const displayedCategories = useMemo(() => {
    if (dbCategories.size === 0) return categories; // fallback while loading
    const staticByName = new Map(categories.map((c) => [c.name.toLowerCase(), c]));
    return Array.from(dbCategories)
      .map((name) => {
        const found = staticByName.get(name.toLowerCase());
        return found ?? { id: `db-${name}`, name, icon: "📚", courseCount: 0 };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [dbCategories]);

  return (
    <nav
      ref={navRef}
      aria-label="Course categories"
      className="border-b bg-card"
    >
      <div className="container flex items-center gap-2">
        {/* Mobile drawer trigger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden gap-2"
              aria-label="Browse categories"
            >
              <Menu className="h-4 w-4" /> Categories
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[88vw] max-w-sm p-0">
            <SheetHeader className="border-b p-4">
              <SheetTitle>
                {mobileCat ? (
                  <button
                    className="flex items-center gap-2 text-sm"
                    onClick={() => setMobileCat(null)}
                  >
                    <X className="h-4 w-4" /> Back
                  </button>
                ) : (
                  "Browse categories"
                )}
              </SheetTitle>
            </SheetHeader>
            <div className="overflow-y-auto h-[calc(100vh-65px)]">
              {!mobileCat ? (
                <ul role="menu">
                  {displayedCategories.map((cat) => (
                    <li key={cat.id} role="none">
                      <button
                        role="menuitem"
                        onClick={() => setMobileCat(cat.name)}
                        className="flex w-full items-center justify-between gap-3 border-b px-4 py-3 text-left text-sm hover:bg-accent"
                      >
                        <span className="flex items-center gap-3">
                          <span className="text-xl">{cat.icon}</span>
                          <span className="font-medium">{cat.name}</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div>
                  <button
                    onClick={() => {
                      onSelect?.(mobileCat);
                      setMobileOpen(false);
                    }}
                    className="block w-full border-b px-4 py-3 text-left text-sm font-semibold text-primary hover:bg-accent"
                  >
                    View all in {mobileCat}
                  </button>
                  {getSubs(mobileCat).map((sub) => (
                    <div key={sub.name} className="border-b">
                      <p className="bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {sub.name}
                      </p>
                      <ul role="menu">
                        {sub.topics.map((topic) => (
                          <li key={topic} role="none">
                            <button
                              role="menuitem"
                              onClick={() => goToTopic(mobileCat, topic)}
                              className="block w-full px-4 py-2.5 text-left text-sm hover:bg-accent"
                            >
                              {topic}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Desktop tabs */}
        <div
          role="menubar"
          aria-label="Course categories"
          className="relative hidden md:flex flex-wrap items-center gap-1"
        >
          {displayedCategories.map((cat, idx) => {
            const subs = getSubs(cat.name);
            const isOpen = open === cat.name;
            const isActive = active === cat.name;
            const menuId = `cat-menu-${cat.id}`;
            return (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => handleEnter(cat.name)}
                onMouseLeave={handleLeave}
              >
                <button
                  ref={(el) => (buttonRefs.current[idx] = el)}
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  aria-controls={menuId}
                  tabIndex={focusIndex === idx ? 0 : -1}
                  onFocus={() => setFocusIndex(idx)}
                  onKeyDown={(e) => handleKeyDown(e, idx, cat.name)}
                  onClick={() => {
                    onSelect?.(isActive ? "all" : cat.name);
                    isOpen ? closeMenu() : handleEnter(cat.name);
                  }}
                  className={cn(
                    "flex items-center gap-1 whitespace-nowrap px-4 py-3 text-sm font-bold transition-colors border-b-2",
                    isActive || isOpen
                      ? "text-primary border-primary"
                      : "text-foreground border-transparent hover:text-primary",
                  )}
                >
                  <span>{cat.name}</span>
                  {subs.length > 0 && (
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        isOpen && "rotate-180",
                      )}
                      aria-hidden
                    />
                  )}
                </button>

                {isOpen && subs.length > 0 && (
                  <div
                    id={menuId}
                    role="menu"
                    aria-label={`${cat.name} subcategories`}
                    className="absolute left-0 top-full z-50 flex bg-popover text-popover-foreground border rounded-md shadow-xl min-w-[640px]"
                  >
                    <ul className="w-60 border-r py-2" role="none">
                      {subs.map((sub, sidx) => (
                        <li key={sub.name} role="none">
                          <button
                            role="menuitem"
                            onMouseEnter={() => setActiveSub(sidx)}
                            onFocus={() => setActiveSub(sidx)}
                            onClick={() => {
                              onSelect?.(cat.name);
                              closeMenu();
                            }}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm transition-colors",
                              activeSub === sidx
                                ? "bg-accent text-accent-foreground"
                                : "hover:bg-accent/50",
                            )}
                          >
                            <span>{sub.name}</span>
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </button>
                        </li>
                      ))}
                    </ul>

                    <div className="flex-1 p-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Popular topics
                      </p>
                      <ul className="flex flex-col gap-1" role="none">
                        {(subs[activeSub]?.topics || []).map((topic) => (
                          <li key={topic} role="none">
                            <button
                              role="menuitem"
                              onClick={() => goToTopic(cat.name, topic)}
                              className="w-full rounded-sm px-2 py-1 text-left text-sm text-foreground hover:bg-accent hover:text-primary"
                            >
                              {topic}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default CategoriesNavbar;
