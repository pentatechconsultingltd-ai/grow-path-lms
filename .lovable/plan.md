
This is a large multi-area change. Recommend phasing it. Below is the full plan; I'll implement phase-by-phase on your go.

## Phase A — Foundations (shared building blocks)
Files: new
- `src/hooks/useRole.ts` — exports `role`, `isAdmin`, `isInstructor`, `canPublish`, `canDeleteCourse`, `canAssignInstructor`, `canSetPrice`, `builderBasePath` (uses existing AuthContext + user_roles).
- `src/components/courses/CourseNameLink.tsx` — clickable title + subtitle with shadcn Tooltip ("Open course builder"), routes to `${builderBasePath}/:id/builder`.
- `src/components/courses/InstructorCell.tsx` — renders Admin badge (purple, "Creator" chip) when creator role is admin and no assigned instructor; otherwise the assigned instructor avatar+name. Never returns "Unknown".
- `src/components/courses/StatusBadge.tsx` — unified chip for `draft / under_review / published / archived` (admin labels) and instructor labels (`In Progress / Awaiting Approval / Live / Archived`).
- `src/components/courses/CourseThumbnail.tsx` — image if `thumbnail_url`, else category-colored initials square.
- `src/components/courses/CourseActionsMenu.tsx` — MoreHorizontal dropdown filtered by role: Open Builder, Edit Info (Sheet), Preview, Duplicate, Change Status submenu, Assign Instructor, Delete.

## Phase B — Admin Courses page rewrite
File: `src/pages/AdminCourses.tsx`
- Replace icon strip with `CourseActionsMenu`.
- Use `CourseNameLink`, `InstructorCell`, `StatusBadge`, `CourseThumbnail`.
- Convert "Quick Add" Dialog → right `Sheet` with React Hook Form + Zod (title, category, level, assign instructor, price KES, status radio Draft/Publish). On submit → insert row → navigate to `/admin/courses/:id/builder`.
- Empty state component.
- Subtitle column merged into Course cell (uses `subtitle` column added in Phase 0).
- Edit Info opens a Sheet (no full nav).

## Phase C — Admin Course Builder
Route: add `/admin/courses/:courseId/builder` in `App.tsx` (alias to existing curriculum, then upgrade).
File: `src/pages/admin/CourseBuilderPage.tsx` (new) — two-panel layout
- Left: sections accordion + lessons list with @dnd-kit drag, type icons, free-preview eye, MoreHorizontal per-row.
- Right: empty state → `ContentTypePicker` (3×2 grid) → editor by type.
- Top bar: Back · title · StatusBadge · Preview · Save Draft · Publish (admin only) · ⋯
- Editors:
  - `VideoEditor.tsx` (Supabase storage upload, progress bar, `<video>` preview, transcript/captions/download/duration)
  - `UrlEmbedEditor.tsx` — URL paste, auto-detect YouTube/Vimeo/Loom/Google Doc/Figma/website, embed iframe, platform chip
  - `FileEditor.tsx` — multi-file upload, sortable
  - `QuizEditor.tsx` — wraps existing `InstructorQuizBuilder` logic
  - `AssignmentEditor.tsx` — instructions + due date + max points
  - `LiveEditor.tsx` — meeting URL + scheduled_at
- Shared "Lesson settings" collapsible (free preview, completion criteria, duration, notes, resources).

Note: requires DB columns on `lessons` (`content_type`, `url`, `embed_provider`, `transcript`, `allow_download`, `is_free_preview`, `notes`) and a `lesson_resources` table. Will create migration in this phase.

## Phase D — Instructor permissions + courses page
File: `src/pages/InstructorCourses.tsx`
- Filter to courses where `created_by = auth.uid()` OR `instructor_id = auth.uid()`.
- Status labels mapped to instructor terms.
- Actions menu: Open Builder, Preview, Edit Info, Submit for Review (only if draft).
- Remove Publish, price, delete UI for instructors.
File: `src/pages/InstructorCreateCourse.tsx`
- Remove Publish button, remove price field.
- Top bar: Back · Save Draft · Submit for Review (sets status `under_review`).
- Add Prerequisites / Target Audience / Course Requirements sections using existing `requirements`, `target_audience` arrays + new `prerequisites` array (will add column).
File: `src/pages/instructor/CourseBuilderPage.tsx` (new, mirrors admin builder)
- No Publish button, no admin controls.
- Read-only banner + disabled inputs when status is `under_review` or `published`, with "Request Edit Access" button.

## Phase E — Cleanup
- Remove old "edit curriculum" icon entry path (keep route as alias to builder).
- Replace any remaining `"Unknown"` literals with `InstructorCell`.
- Memory file `mem://design/course-tables` capturing the rules so future work doesn't regress.

## Open questions
1. URL embed oEmbed fetching — should we call YouTube/Vimeo oEmbed from a Supabase edge function (to avoid CORS), or just regex-detect platform and skip metadata fetch in v1?
2. `lesson_resources` table — OK to add now, or store resources as JSONB on `lessons`?
3. Live session — store meeting URL + scheduled_at on lesson row, or new `live_sessions` table?

Recommend you reply with: which phases to ship now (e.g. "A+B+D first, then C+E"), and quick answers to the 3 open questions above. Default suggestion: **ship A + B + D first** (highest user-facing value, no schema additions besides what Phase 0 already added) and treat **C** as a follow-up since it needs more DB work.
