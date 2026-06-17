import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/layout/AppLayout";
import DashboardLayout from "@/components/layout/DashboardLayout";
// Legacy TenantAdminLayout intentionally not imported, each org has its own layout.
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AuthDialog from "@/components/auth/AuthDialog";
import RouteProgress from "@/components/layout/RouteProgress";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import TenantNotFound from "@/pages/TenantNotFound";

// DEV-only auth debug panel. Hard-gated by import.meta.env.DEV at the call site
// so the production bundle never includes it (Vite tree-shakes the dynamic import).
const AuthDebugPanel = import.meta.env.DEV
  ? lazy(() => import("@/components/dev/AuthDebugPanel"))
  : null;

// Eager: tiny landing-critical pages
import Index from "./pages/Index";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";
import Status from "./pages/Status";

// Lazy-loaded: code-split everything else so initial bundle stays small.
const Courses = lazy(() => import("./pages/Courses"));
const CourseDetail = lazy(() => import("./pages/CourseDetail"));
const Categories = lazy(() => import("./pages/Categories"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const StudentCourses = lazy(() => import("./pages/StudentCourses"));
const StudentProfile = lazy(() => import("./pages/StudentProfile"));
const StudentAttachment = lazy(() => import("./pages/StudentAttachment"));
const HelpSupport = lazy(() => import("./pages/HelpSupport"));
const InstructorDashboard = lazy(() => import("./pages/InstructorDashboard"));
const InstructorCourses = lazy(() => import("./pages/InstructorCourses"));
const InstructorStudents = lazy(() => import("./pages/InstructorStudents"));
const InstructorCreateCourse = lazy(() => import("./pages/InstructorCreateCourse"));
const InstructorCurriculum = lazy(() => import("./pages/InstructorCurriculum"));
const InstructorQuizBuilder = lazy(() => import("./pages/InstructorQuizBuilder"));
const InstructorProfile = lazy(() => import("./pages/InstructorProfile"));
const InstructorInvitations = lazy(() => import("./pages/InstructorInvitations"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminCourses = lazy(() => import("./pages/AdminCourses"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const AdminUserDetail = lazy(() => import("./pages/AdminUserDetail"));
const AdminInstructors = lazy(() => import("./pages/AdminInstructors"));
const AdminInstructorApplications = lazy(() => import("./pages/AdminInstructorApplications"));
const AdminInstitutions = lazy(() => import("./pages/AdminInstitutions"));
const AdminPayments = lazy(() => import("./pages/AdminPayments"));
const AdminPlans = lazy(() => import("./pages/AdminPlans"));
const AdminHomepage = lazy(() => import("./pages/AdminHomepage"));
const AdminNews = lazy(() => import("./pages/AdminNews"));
const AdminResources = lazy(() => import("./pages/AdminResources"));
const NewsList = lazy(() => import("./pages/NewsList"));
const NewsDetail = lazy(() => import("./pages/NewsDetail"));
const AdminReports = lazy(() => import("./pages/AdminReports"));
const AdminAuditLog = lazy(() => import("./pages/AdminAuditLog"));
const AdminAnnouncements = lazy(() => import("./pages/AdminAnnouncements"));
const AdminCourseAssignment = lazy(() => import("./pages/AdminCourseAssignment"));
const AdminInvitations = lazy(() => import("./pages/AdminInvitations"));
const AdminSettings = lazy(() => import("./pages/AdminSettings"));
const AdminDemoRequests = lazy(() => import("./pages/AdminDemoRequests"));
const AdminTenants = lazy(() => import("./pages/AdminTenants"));
const AdminTenantNew = lazy(() => import("./pages/AdminTenantNew"));
const AdminTenantDetail = lazy(() => import("./pages/AdminTenantDetail"));
// Per-org isolated dashboards (no shared page-level imports across org types)
const InstitutionLayout = lazy(() => import("./dashboards/institution/InstitutionLayout"));
const InstitutionOverview = lazy(() => import("./dashboards/institution/pages/InstitutionOverview"));
const InstitutionCohorts = lazy(() => import("./dashboards/institution/pages/InstitutionCohorts"));
const InstitutionCohortDetail= lazy(() => import("./dashboards/institution/pages/InstitutionCohortDetail"));
const InstitutionTrainees = lazy(() => import("./dashboards/institution/pages/InstitutionTrainees"));
const InstitutionUsers = lazy(() => import("./dashboards/institution/pages/InstitutionUsers"));
const InstitutionRequests = lazy(() => import("./dashboards/institution/pages/InstitutionRequests"));
const InstitutionCourses = lazy(() => import("./dashboards/institution/pages/InstitutionCourses"));
const InstitutionReports = lazy(() => import("./dashboards/institution/pages/InstitutionReports"));
const InstitutionSettings = lazy(() => import("./dashboards/institution/pages/InstitutionSettings"));

const CorporateLayout = lazy(() => import("./dashboards/corporate/CorporateLayout"));
const CorporateOverview = lazy(() => import("./dashboards/corporate/pages/CorporateOverview"));
const CorporateCohorts = lazy(() => import("./dashboards/corporate/pages/CorporateCohorts"));
const CorporateCohortDetail = lazy(() => import("./dashboards/corporate/pages/CorporateCohortDetail"));
const CorporateTrainees = lazy(() => import("./dashboards/corporate/pages/CorporateTrainees"));
const CorporateUsers = lazy(() => import("./dashboards/corporate/pages/CorporateUsers"));
const CorporateRequests = lazy(() => import("./dashboards/corporate/pages/CorporateRequests"));
const CorporateCourses = lazy(() => import("./dashboards/corporate/pages/CorporateCourses"));
const CorporateReports = lazy(() => import("./dashboards/corporate/pages/CorporateReports"));
const CorporateSettings = lazy(() => import("./dashboards/corporate/pages/CorporateSettings"));
const CorporateBilling = lazy(() => import("./dashboards/corporate/pages/CorporateBilling"));
const CorporateHelp = lazy(() => import("./dashboards/corporate/pages/CorporateHelp"));
const InstitutionHelp = lazy(() => import("./dashboards/institution/pages/InstitutionHelp"));
const NgoHelp = lazy(() => import("./dashboards/ngo/pages/NgoHelp"));
const IndividualHelp = lazy(() => import("./dashboards/individual/pages/IndividualHelp"));

const NgoLayout = lazy(() => import("./dashboards/ngo/NgoLayout"));
const NgoOverview = lazy(() => import("./dashboards/ngo/pages/NgoOverview"));
const NgoCohorts = lazy(() => import("./dashboards/ngo/pages/NgoCohorts"));
const NgoCohortDetail = lazy(() => import("./dashboards/ngo/pages/NgoCohortDetail"));
const NgoTrainees = lazy(() => import("./dashboards/ngo/pages/NgoTrainees"));
const NgoUsers = lazy(() => import("./dashboards/ngo/pages/NgoUsers"));
const NgoRequests = lazy(() => import("./dashboards/ngo/pages/NgoRequests"));
const NgoCourses = lazy(() => import("./dashboards/ngo/pages/NgoCourses"));
const NgoReports = lazy(() => import("./dashboards/ngo/pages/NgoReports"));
const NgoSettings = lazy(() => import("./dashboards/ngo/pages/NgoSettings"));

const IndividualLayout = lazy(() => import("./dashboards/individual/IndividualLayout"));
const IndividualOverview = lazy(() => import("./dashboards/individual/pages/IndividualOverview"));
const IndividualCohorts = lazy(() => import("./dashboards/individual/pages/IndividualCohorts"));
const IndividualCohortDetail = lazy(() => import("./dashboards/individual/pages/IndividualCohortDetail"));
const IndividualTrainees = lazy(() => import("./dashboards/individual/pages/IndividualTrainees"));
const IndividualUsers = lazy(() => import("./dashboards/individual/pages/IndividualUsers"));
const IndividualRequests = lazy(() => import("./dashboards/individual/pages/IndividualRequests"));
const IndividualCourses = lazy(() => import("./dashboards/individual/pages/IndividualCourses"));
const IndividualReports = lazy(() => import("./dashboards/individual/pages/IndividualReports"));
const IndividualSettings = lazy(() => import("./dashboards/individual/pages/IndividualSettings"));

const InstitutionLiveClasses = lazy(() => import("./dashboards/institution/pages/InstitutionLiveClasses"));
const CorporateLiveClasses = lazy(() => import("./dashboards/corporate/pages/CorporateLiveClasses"));
const NgoLiveClasses = lazy(() => import("./dashboards/ngo/pages/NgoLiveClasses"));
const IndividualLiveClasses = lazy(() => import("./dashboards/individual/pages/IndividualLiveClasses"));

const LegacyTenantRedirect = lazy(() => import("./lib/orgRouting"));
const AcceptInvitation = lazy(() => import("./pages/AcceptInvitation"));
const CorporateJoin = lazy(() => import("./pages/CorporateJoin"));
const TraineeDashboard = lazy(() => import("./pages/TraineeDashboard"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const CourseLearning = lazy(() => import("./pages/CourseLearning"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Institutions = lazy(() => import("./pages/business/Institutions"));
const NGOs = lazy(() => import("./pages/business/NGOs"));
const Corporates = lazy(() => import("./pages/business/Corporates"));
const Individuals = lazy(() => import("./pages/business/Individuals"));
const PublicReport = lazy(() => import("./pages/PublicReport"));
const TestCatalog = lazy(() => import("./pages/TestCatalog"));

/**
 * Prefetch lightweight, audience-agnostic routes during idle time.
 * Role-specific prefetching happens in `RolePrefetcher` once the cached
 * session resolves, so each user only downloads chunks they actually need.
 */
const prefetchCommonRoutes = () => {
  const idle: (cb: () => void) => void =
    (window as any).requestIdleCallback?.bind(window) ??
    ((cb: () => void) => window.setTimeout(cb, 200));
  idle(() => {
    import("./pages/Courses");
    import("./pages/CourseDetail");
  });
};

/**
 * Role → primary post-login destination. Mapping mirrors `dashboardPathFor`
 * in AuthContext but is also used to drive idle-time prefetching of the
 * route component (and its direct children) before any navigation happens.
 */
const ROLE_PREFETCH: Record<string, () => Promise<unknown>[]> = {
  admin: () => [
    import("./pages/AdminDashboard"),
    import("./pages/AdminUsers"),
    import("./pages/AdminCourses"),
  ],
  // tenant_admin shares the admin dashboard for now; kept as a separate key
  // so the mapping stays explicit and easy to split later.
  tenant_admin: () => [import("./pages/AdminDashboard")],
  super_admin: () => [import("./pages/TestCatalog")],
  instructor: () => [
    import("./pages/InstructorDashboard"),
    import("./pages/InstructorCourses"),
  ],
  student: () => [
    import("./pages/StudentDashboard"),
    import("./pages/StudentCourses"),
    import("./pages/CourseLearning"),
  ],
};

const RolePrefetcher = () => {
  const { userRole } = useAuth();
  useEffect(() => {
    if (!userRole) return;
    const loader = ROLE_PREFETCH[userRole];
    if (!loader) return;
    const idle: (cb: () => void) => void =
      (window as any).requestIdleCallback?.bind(window) ??
      ((cb: () => void) => window.setTimeout(cb, 200));
    idle(() => { loader(); });
  }, [userRole]);
  return null;
};

/**
 * Subdomain enforcement.
 * - On a tenant subdomain (tenant !== null): super_admin is bounced to the root domain.
 * - On the root domain (tenant === null): tenant_admin lands on /tenant/dashboard via auth context.
 * - On a subdomain whose slug doesn't resolve: render TenantNotFound (no fall-through).
 */
const SubdomainGate = ({ children }: { children: React.ReactNode }) => {
  const { tenant, slug, notFound, loading } = useTenant();
  const { userRole, initialising } = useAuth();
  const location = useLocation();

  if (loading || initialising) return null;
  if (slug && notFound) return <TenantNotFound />;

  const publicAuth = ["/login", "/signup", "/forgot-password", "/reset-password"];
  const isPublicAuth = publicAuth.includes(location.pathname);

  if (tenant && userRole === "super_admin" && !isPublicAuth) {
    if (typeof window !== "undefined") {
      window.location.href = "https://cloudproject.click" + location.pathname;
      return null;
    }
  }
  return <>{children}</>;
};

const App = () => {
  useEffect(() => {
    prefetchCommonRoutes();
  }, []);

  return (
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <RouteProgress />
      <AuthDialog />
      <RolePrefetcher />
      {import.meta.env.DEV && AuthDebugPanel && (
        <Suspense fallback={null}>
          <AuthDebugPanel />
        </Suspense>
      )}
      <SubdomainGate>
      <Suspense fallback={null}>
        <Routes>
          {/* Lightweight status page, no layout, no providers needed. */}
          <Route path="/status" element={<Status />} />

          {/* In-app QA test catalogue, standalone (super_admin only). */}
          <Route
            path="/qa"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <TestCatalog />
              </ProtectedRoute>
            }
          />

          {/* Public + student routes with navbar/footer */}
          <Route element={<AppLayout />}>
            <Route path="/" element={<Index />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:id" element={<CourseDetail />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/business/institutions" element={<Institutions />} />
            <Route path="/business/ngos" element={<NGOs />} />
            <Route path="/business/corporates" element={<Corporates />} />
            <Route path="/business/individuals" element={<Individuals />} />
            <Route path="/news" element={<NewsList />} />
            <Route path="/news/:slug" element={<NewsDetail />} />
          </Route>

          {/* Public invitation acceptance (no layout) */}
          <Route path="/invite/:token" element={<AcceptInvitation />} />
          <Route path="/join/:token" element={<CorporateJoin />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/r/:token" element={<PublicReport />} />

          {/* Branded trainee dashboard (tenant subdomain). Students only. */}
          <Route
            path="/trainee/dashboard"
            element={
              <ProtectedRoute>
                <TraineeDashboard />
              </ProtectedRoute>
            }
          />


          {/* Student dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute redirectInstructor>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/courses"
            element={
              <ProtectedRoute redirectInstructor>
                <StudentCourses />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute redirectInstructor>
                <StudentProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/attachment"
            element={
              <ProtectedRoute redirectInstructor>
                <StudentAttachment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/help"
            element={
              <ProtectedRoute redirectInstructor>
                <HelpSupport />
              </ProtectedRoute>
            }
          />

          {/* Instructor dashboard with sidebar */}
          <Route
            element={
              <ProtectedRoute requiredRole="instructor">
                <DashboardLayout role="instructor" />
              </ProtectedRoute>
            }
          >
            <Route path="/instructor/dashboard" element={<InstructorDashboard />} />
            <Route path="/instructor/courses" element={<InstructorCourses />} />
            <Route path="/instructor/students" element={<InstructorStudents />} />
            <Route path="/instructor/create-course" element={<InstructorCreateCourse />} />
            <Route path="/instructor/course/:courseId/curriculum" element={<InstructorCurriculum />} />
            <Route path="/instructor/course/:courseId/quiz" element={<InstructorQuizBuilder />} />
            <Route path="/instructor/settings" element={<InstructorProfile />} />
            <Route path="/instructor/invitations" element={<InstructorInvitations />} />
            <Route path="/instructor/institutions" element={<AdminInstitutions />} />
          </Route>

          {/* Admin dashboard with sidebar */}
          <Route
            element={
              <ProtectedRoute requiredRole="admin">
                <DashboardLayout role="admin" />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/courses" element={<AdminCourses />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/users/:userId" element={<AdminUserDetail />} />
            <Route path="/admin/instructors" element={<AdminInstructors />} />
            <Route path="/admin/instructor-applications" element={<AdminInstructorApplications />} />
            
            <Route path="/admin/payments" element={<AdminPayments />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/audit-log" element={<AdminAuditLog />} />
            <Route path="/admin/announcements" element={<AdminAnnouncements />} />
            <Route path="/admin/plans" element={<AdminPlans />} />
            <Route path="/admin/homepage" element={<AdminHomepage />} />
            <Route path="/admin/news" element={<AdminNews />} />
            <Route path="/admin/resources" element={<AdminResources />} />
            <Route path="/admin/assignments" element={<AdminCourseAssignment />} />
            <Route path="/admin/invitations" element={<AdminInvitations />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/demo-requests" element={<AdminDemoRequests />} />
            <Route path="/admin/create-course" element={<InstructorCreateCourse />} />
            <Route path="/admin/course/:courseId/curriculum" element={<InstructorCurriculum />} />
            <Route path="/admin/course/:courseId/quiz" element={<InstructorQuizBuilder />} />
            <Route path="/admin/tenants" element={<AdminTenants />} />
            <Route path="/admin/tenants/new" element={<AdminTenantNew />} />
            <Route path="/admin/tenants/:id" element={<AdminTenantDetail />} />
          </Route>

          {/* Legacy /tenant/* paths bounce to the org-specific dashboard. */}
          <Route
            path="/tenant/*"
            element={
              <ProtectedRoute requiredRole="tenant_admin">
                <LegacyTenantRedirect />
              </ProtectedRoute>
            }
          />

          {/* Institution dashboard, fully isolated namespace */}
          <Route
            element={
              <ProtectedRoute requiredRole="tenant_admin">
                <InstitutionLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/institution/overview" element={<InstitutionOverview />} />
            <Route path="/institution/cohorts" element={<InstitutionCohorts />} />
            <Route path="/institution/cohorts/:id" element={<InstitutionCohortDetail />} />
            <Route path="/institution/trainees" element={<InstitutionTrainees />} />
            <Route path="/institution/users" element={<InstitutionUsers />} />
            <Route path="/institution/requests" element={<InstitutionRequests />} />
            <Route path="/institution/courses" element={<InstitutionCourses />} />
            <Route path="/institution/reports" element={<InstitutionReports />} />
            <Route path="/institution/live-classes" element={<InstitutionLiveClasses />} />
            <Route path="/institution/settings" element={<InstitutionSettings />} />
            <Route path="/institution/help" element={<InstitutionHelp />} />
          </Route>

          {/* Corporate dashboard, fully isolated namespace */}
          <Route
            element={
              <ProtectedRoute requiredRole="tenant_admin">
                <CorporateLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/corporate/overview" element={<CorporateOverview />} />
            <Route path="/corporate/cohorts" element={<CorporateCohorts />} />
            <Route path="/corporate/cohorts/:id" element={<CorporateCohortDetail />} />
            <Route path="/corporate/trainees" element={<CorporateTrainees />} />
            <Route path="/corporate/users" element={<CorporateUsers />} />
            <Route path="/corporate/requests" element={<CorporateRequests />} />
            <Route path="/corporate/courses" element={<CorporateCourses />} />
            <Route path="/corporate/reports" element={<CorporateReports />} />
            <Route path="/corporate/live-classes" element={<CorporateLiveClasses />} />
            <Route path="/corporate/billing" element={<CorporateBilling />} />
            <Route path="/corporate/settings" element={<CorporateSettings />} />
            <Route path="/corporate/help" element={<CorporateHelp />} />
          </Route>

          {/* NGO dashboard, fully isolated namespace */}
          <Route
            element={
              <ProtectedRoute requiredRole="tenant_admin">
                <NgoLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/ngo/overview" element={<NgoOverview />} />
            <Route path="/ngo/cohorts" element={<NgoCohorts />} />
            <Route path="/ngo/cohorts/:id" element={<NgoCohortDetail />} />
            <Route path="/ngo/trainees" element={<NgoTrainees />} />
            <Route path="/ngo/users" element={<NgoUsers />} />
            <Route path="/ngo/requests" element={<NgoRequests />} />
            <Route path="/ngo/courses" element={<NgoCourses />} />
            <Route path="/ngo/reports" element={<NgoReports />} />
            <Route path="/ngo/live-classes" element={<NgoLiveClasses />} />
            <Route path="/ngo/settings" element={<NgoSettings />} />
            <Route path="/ngo/help" element={<NgoHelp />} />
          </Route>

          {/* Individual dashboard, fully isolated namespace */}
          <Route
            element={
              <ProtectedRoute requiredRole="tenant_admin">
                <IndividualLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/individual/overview" element={<IndividualOverview />} />
            <Route path="/individual/cohorts" element={<IndividualCohorts />} />
            <Route path="/individual/cohorts/:id" element={<IndividualCohortDetail />} />
            <Route path="/individual/trainees" element={<IndividualTrainees />} />
            <Route path="/individual/users" element={<IndividualUsers />} />
            <Route path="/individual/requests" element={<IndividualRequests />} />
            <Route path="/individual/courses" element={<IndividualCourses />} />
            <Route path="/individual/reports" element={<IndividualReports />} />
            <Route path="/individual/live-classes" element={<IndividualLiveClasses />} />
            <Route path="/individual/settings" element={<IndividualSettings />} />
            <Route path="/individual/help" element={<IndividualHelp />} />
          </Route>

          <Route
            path="/checkout/:courseId"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />

          <Route
            path="/course/:courseId/learn"
            element={
              <ProtectedRoute>
                <CourseLearning />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      </SubdomainGate>
    </TooltipProvider>
  );
};

export default App;
