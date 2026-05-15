import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import CourseCard from "@/components/courses/CourseCard";
import CategoriesNavbar from "@/components/courses/CategoriesNavbar";
import { categories } from "@/data/mockData";
import SearchBar from "@/components/search/SearchBar";
import { useCourseSearch } from "@/hooks/useCourseSearch";
import { PageLoading } from "@/components/ui/skeletons";

const ITEMS_PER_PAGE_OPTIONS = [8, 12, 16];

const Courses = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  const urlCategory = searchParams.get("category") || "all";
  const urlLevel = searchParams.get("level") || "all";

  const [search, setSearch] = useState(urlQuery);
  const [category, setCategory] = useState(urlCategory);
  const [level, setLevel] = useState(urlLevel);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(8);
  const [catScrollIndex, setCatScrollIndex] = useState(0);

  // Sync local state when URL changes (e.g. navigating from navbar search)
  useEffect(() => {
    setSearch(urlQuery);
  }, [urlQuery]);

  // Persist filters to URL so navigation preserves search state
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (search.trim()) next.set("q", search.trim());
    else next.delete("q");
    if (category !== "all") next.set("category", category);
    else next.delete("category");
    if (level !== "all") next.set("level", level);
    else next.delete("level");
    setSearchParams(next, { replace: true });
  }, [search, category, level]); // eslint-disable-line react-hooks/exhaustive-deps

  const filters = useMemo(() => ({ category, level }), [category, level]);

  const { data, isLoading } = useCourseSearch({
    query: search,
    filters,
    page,
    perPage,
  });

  const rows = data?.rows || [];
  const total = data?.total || 0;
  const instructorNames = data?.instructorNames || {};

  const courses = useMemo(
    () =>
      rows.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description || "",
        instructor: instructorNames[c.instructor_id] || "Instructor",
        category: c.category,
        thumbnail: c.thumbnail_url || "",
        price: c.price,
        rating: c.rating || 0,
        students: c.students_count || 0,
        lessons: 0,
        duration: "",
        level: c.level as "Beginner" | "Intermediate" | "Advanced",
        likes: c.students_count || 0,
        hasCertificate: true,
      })),
    [rows, instructorNames]
  );

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, totalPages);

  useEffect(() => { setPage(1); }, [search, category, level, perPage]);

  const visibleCats = 3;
  const maxCatScroll = Math.max(0, categories.length - visibleCats);

  const pageNumbers = useMemo(() => {
    const pages: (number | "ellipsis")[] = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i <= 3 || i === totalPages || Math.abs(i - currentPage) <= 1) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "ellipsis") {
        pages.push("ellipsis");
      }
    }
    return pages;
  }, [totalPages, currentPage]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-50 to-green-50 dark:from-muted/30 dark:to-muted/10 py-10 md:py-14">
        <div className="container">
          <h1 className="text-2xl font-bold md:text-3xl text-foreground">
            Explore Our Course Library
          </h1>
          <p className="mt-2 text-muted-foreground max-w-2xl">
            Choose from our curated courses and learning paths. Find the right course to upskill and advance your career.
          </p>
        </div>
      </div>

      <CategoriesNavbar active={category} onSelect={setCategory} />


      <div className="container py-8">
        {/* Course Categories carousel */}
        <h2 className="text-lg font-bold mb-4">Course Categories</h2>
        <div className="flex items-center gap-3 mb-8">
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 rounded-full h-10 w-10"
            disabled={catScrollIndex === 0}
            onClick={() => setCatScrollIndex(Math.max(0, catScrollIndex - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex gap-3 overflow-hidden flex-1">
            {categories.slice(catScrollIndex, catScrollIndex + visibleCats + 1).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(category === cat.name ? "all" : cat.name)}
                className={`flex items-center gap-3 rounded-lg border px-5 py-3 text-left transition-colors flex-1 min-w-0 ${
                  category === cat.name
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <span className="text-2xl shrink-0">{cat.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.courseCount} Courses <ArrowRight className="inline h-3 w-3" /></p>
                </div>
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 rounded-full h-10 w-10"
            disabled={catScrollIndex >= maxCatScroll}
            onClick={() => setCatScrollIndex(Math.min(maxCatScroll, catScrollIndex + 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Filter row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-8">
          <div className="flex gap-3">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Filter by Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="Beginner">Beginner</SelectItem>
                <SelectItem value="Intermediate">Intermediate</SelectItem>
                <SelectItem value="Advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-72">
            <SearchBar
              placeholder="Search for courses..."
              autoFillLast={false}
              onSubmitOverride={(q) => setSearch(q)}
            />
          </div>
        </div>

        {/* Course grid */}
        {isLoading ? (
          <div className="flex justify-center py-16">
            <PageLoading />
          </div>
        ) : (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}

        {!isLoading && courses.length === 0 && (
          <div className="mt-12 text-center text-muted-foreground">
            <p className="text-lg font-medium">No courses found</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && total > 0 && (
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-primary font-medium">
              Showing <span className="font-bold">{(currentPage - 1) * perPage + 1} - {Math.min(currentPage * perPage, total)}</span> of <span className="font-bold">{total}</span>
            </p>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                ‹ prev
              </Button>
              {pageNumbers.map((p, i) =>
                p === "ellipsis" ? (
                  <span key={`e-${i}`} className="px-1 text-muted-foreground">…</span>
                ) : (
                  <Button
                    key={p}
                    variant={p === currentPage ? "default" : "ghost"}
                    size="sm"
                    className="w-8 h-8 p-0"
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </Button>
                )
              )}
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                next ›
              </Button>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Items per page</span>
              <Select value={String(perPage)} onValueChange={(v) => setPerPage(Number(v))}>
                <SelectTrigger className="w-16 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ITEMS_PER_PAGE_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Courses;
