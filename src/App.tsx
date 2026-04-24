import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import AppLayout from "@/components/layout/AppLayout";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Categories from "./pages/Categories";
import StudentDashboard from "./pages/StudentDashboard";
import InstructorDashboard from "./pages/InstructorDashboard";
import InstructorCourses from "./pages/InstructorCourses";
import InstructorCreateCourse from "./pages/InstructorCreateCourse";
import InstructorCurriculum from "./pages/InstructorCurriculum";
import InstructorQuizBuilder from "./pages/InstructorQuizBuilder";
import InstructorProfile from "./pages/InstructorProfile";
import InstructorInvitations from "./pages/InstructorInvitations";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCourses from "./pages/AdminCourses";
import AdminUsers from "./pages/AdminUsers";
import AdminUserDetail from "./pages/AdminUserDetail";
import AdminInstructors from "./pages/AdminInstructors";
import AdminInstitutions from "./pages/AdminInstitutions";
import AdminPayments from "./pages/AdminPayments";
import AdminReports from "./pages/AdminReports";
import AdminCourseAssignment from "./pages/AdminCourseAssignment";
import AdminInvitations from "./pages/AdminInvitations";
import AdminSettings from "./pages/AdminSettings";
import AdminDemoRequests from "./pages/AdminDemoRequests";
import AcceptInvitation from "./pages/AcceptInvitation";
import Unsubscribe from "./pages/Unsubscribe";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import CourseLearning from "./pages/CourseLearning";
import StudentCourses from "./pages/StudentCourses";
import StudentProfile from "./pages/StudentProfile";
import Checkout from "./pages/Checkout";
import Institutions from "./pages/business/Institutions";
import NGOs from "./pages/business/NGOs";
import Corporates from "./pages/business/Corporates";
import Individuals from "./pages/business/Individuals";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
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

            {/* Student dashboard with its own sidebar layout */}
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

            {/* Checkout (full-screen, no layout) */}
            <Route
              path="/checkout/:courseId"
              element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              }
            />

            {/* Learning interface (full-screen, no layout) */}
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
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
