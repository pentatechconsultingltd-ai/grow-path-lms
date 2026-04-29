import { lazy, Suspense, useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/layout/AppLayout";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import RouteProgress from "@/components/layout/RouteProgress";
import { useAuth } from "@/contexts/AuthContext";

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

// Lazy-loaded: code-split everything else so initial bundle stays small.
const Courses = lazy(() => import("./pages/Courses"));
const CourseDetail = lazy(() => import("./pages/CourseDetail"));
const Categories = lazy(() => import("./pages/Categories"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const StudentCourses = lazy(() => import("./pages/StudentCourses"));
const StudentProfile = lazy(() => import("./pages/StudentProfile"));
const InstructorDashboard = lazy(() => import("./pages/InstructorDashboard"));
const InstructorCourses = lazy(() => import("./pages/InstructorCourses"));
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
const AdminInstitutions = lazy(() => import("./pages/AdminInstitutions"));
const AdminPayments = lazy(() => import("./pages/AdminPayments"));
const AdminReports = lazy(() => import("./pages/AdminReports"));
const AdminCourseAssignment = lazy(() => import("./pages/AdminCourseAssignment"));
const AdminInvitations = lazy(() => import("./pages/AdminInvitations"));
const AdminSettings = lazy(() => import("./pages/AdminSettings"));
const AdminDemoRequests = lazy(() => import("./pages/AdminDemoRequests"));
const AcceptInvitation = lazy(() => import("./pages/AcceptInvitation"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const CourseLearning = lazy(() => import("./pages/CourseLearning"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Institutions = lazy(() => import("./pages/business/Institutions"));
const NGOs = lazy(() => import("./pages/business/NGOs"));
const Corporates = lazy(() => import("./pages/business/Corporates"));
const Individuals = lazy(() => import("./pages/business/Individuals"));

/**
 * Prefetch the most likely post-login destinations during browser idle time
 * so first navigation never shows a Suspense fallback.
 */
const prefetchCommonRoutes = () => {
  const idle: (cb: () => void) => void =
    (window as any).requestIdleCallback?.bind(window) ??
    ((cb: () => void) => window.setTimeout(cb, 800));
  idle(() => {
    import("./pages/StudentDashboard");
    import("./pages/Courses");
    import("./pages/CourseDetail");
    import("./pages/StudentCourses");
    import("./pages/InstructorDashboard");
    import("./pages/AdminDashboard");
  });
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
      <Suspense fallback={null}>
        <Routes>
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
          </Route>

          {/* Public invitation acceptance (no layout) */}
          <Route path="/invite/:token" element={<AcceptInvitation />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />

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
            <Route path="/admin/institutions" element={<AdminInstitutions />} />
            <Route path="/admin/payments" element={<AdminPayments />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/assignments" element={<AdminCourseAssignment />} />
            <Route path="/admin/invitations" element={<AdminInvitations />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/demo-requests" element={<AdminDemoRequests />} />
            <Route path="/admin/create-course" element={<InstructorCreateCourse />} />
            <Route path="/admin/course/:courseId/curriculum" element={<InstructorCurriculum />} />
            <Route path="/admin/course/:courseId/quiz" element={<InstructorQuizBuilder />} />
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
    </TooltipProvider>
  );
};

export default App;
