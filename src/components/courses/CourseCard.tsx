import { Link } from "react-router-dom";
import { Users, Clock, Star, Award, BookOpen, PlayCircle, ArrowUpRight, Check, ShoppingCart } from "lucide-react";
import type { Course } from "@/data/mockData";
import { stripHtml } from "@/lib/html";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Button } from "@/components/ui/button";

interface CourseCardProps {
  course: Course;
}

const levelStyles: Record<string, { bg: string; text: string; ring: string }> = {
  Beginner: {
    bg: "bg-emerald-50 dark:bg-emerald-500/10",
    text: "text-emerald-700 dark:text-emerald-300",
    ring: "ring-emerald-200/60 dark:ring-emerald-500/20",
  },
  Intermediate: {
    bg: "bg-sky-50 dark:bg-sky-500/10",
    text: "text-sky-700 dark:text-sky-300",
    ring: "ring-sky-200/60 dark:ring-sky-500/20",
  },
  Advanced: {
    bg: "bg-violet-50 dark:bg-violet-500/10",
    text: "text-violet-700 dark:text-violet-300",
    ring: "ring-violet-200/60 dark:ring-violet-500/20",
  },
};

const formatPrice = (n: number) =>
  n === 0 ? "Free" : `KSh ${n.toLocaleString()}`;

const CourseCard = ({ course }: CourseCardProps) => {
  const lvl = levelStyles[course.level] || levelStyles.Beginner;

  return (
    <HoverCard openDelay={200} closeDelay={100}>
      <HoverCardTrigger asChild>
    <Link
      to={`/courses/${course.id}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[hsl(var(--teal))]/40 hover:shadow-xl"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary/5 via-muted to-accent/10">
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <BookOpen className="h-7 w-7" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground line-clamp-2">
              {course.category}
            </span>
          </div>
        )}

        {/* Subtle dark overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Top-left: category pill */}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-white">
          {course.category}
        </span>

        {/* Top-right: certificate */}
        {course.hasCertificate && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[hsl(var(--teal))] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
            <Award className="h-3 w-3" />
            Cert
          </span>
        )}

        {/* Hover Play CTA */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-[hsl(var(--teal))] shadow-xl ring-4 ring-white/30">
            <PlayCircle className="h-8 w-8" />
          </div>
        </div>

        {/* Bottom-left: instructor avatar bubble */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 shadow-sm backdrop-blur dark:bg-slate-900/80">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[hsl(var(--teal))] to-[hsl(var(--brand-primary))] text-[10px] font-bold text-white">
            {course.instructor?.charAt(0).toUpperCase() || "G"}
          </span>
          <span className="max-w-[120px] truncate text-[11px] font-medium text-foreground dark:text-white">
            {course.instructor || "GrowPath"}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Level + rating */}
        <div className="mb-3 flex items-center justify-between">
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ${lvl.bg} ${lvl.text} ${lvl.ring}`}>
            {course.level}
          </span>
          {course.rating > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {course.rating.toFixed(1)}
              <span className="font-normal text-muted-foreground">
                ({course.students.toLocaleString()})
              </span>
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="mb-2 line-clamp-2 min-h-[2.75rem] text-[15px] font-bold leading-snug text-foreground transition-colors group-hover:text-[hsl(var(--teal))]">
          {course.title}
        </h3>

        {/* Description */}
        {course.description && (
          <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {stripHtml(course.description)}
          </p>
        )}

        {/* Meta row */}
        <div className="mt-auto flex items-center gap-4 border-t border-dashed border-border/70 pt-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            {course.lessons} lessons
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {course.duration}
          </span>
          <span className="ml-auto inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {course.students.toLocaleString()}
          </span>
        </div>

        {/* Price + CTA */}
        <div className="mt-4 flex items-center justify-between">
          <span className="text-base font-extrabold tracking-tight text-foreground">
            {formatPrice(course.price)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-foreground/[0.04] px-3 py-1.5 text-xs font-semibold text-foreground transition-all group-hover:bg-[hsl(var(--teal))] group-hover:text-white">
            View course
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </Link>
      </HoverCardTrigger>
      <HoverCardContent
        side="right"
        align="start"
        sideOffset={12}
        className="hidden w-80 p-0 md:block"
      >
        <div className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-base font-bold leading-snug text-foreground">{course.title}</h4>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ${lvl.bg} ${lvl.text} ${lvl.ring}`}>
              {course.level}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {course.duration}
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              {course.lessons} lessons
            </span>
            {course.rating > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {course.rating.toFixed(1)} ({course.students.toLocaleString()})
              </span>
            )}
          </div>
          {course.description && (
            <p className="text-sm leading-relaxed text-muted-foreground line-clamp-4">
              {stripHtml(course.description)}
            </p>
          )}
          <ul className="space-y-1.5 text-sm text-foreground">
            <li className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--teal))]" />
              <span>Taught by {course.instructor || "GrowPath"}</span>
            </li>
            {course.hasCertificate && (
              <li className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--teal))]" />
                <span>Certificate of completion</span>
              </li>
            )}
            <li className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--teal))]" />
              <span>Lifetime access &amp; mobile-friendly</span>
            </li>
          </ul>
          <div className="flex items-center justify-between border-t border-border/60 pt-3">
            <span className="text-lg font-extrabold tracking-tight text-foreground">
              {formatPrice(course.price)}
            </span>
            <Button asChild size="sm" className="bg-[hsl(var(--teal))] text-white hover:bg-[hsl(var(--teal))]/90">
              <Link to={`/courses/${course.id}`}>
                <ShoppingCart className="mr-1.5 h-4 w-4" />
                View course
              </Link>
            </Button>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
};

export default CourseCard;
