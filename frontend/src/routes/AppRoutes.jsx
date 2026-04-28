import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ROUTES from '../config/routes';

// Layout
import DashboardLayout from '../components/layout/DashboardLayout';

// Auth & Public
import Login from '../pages/auth/Login';
import StudentSchedule from '../pages/public/StudentSchedule';

// Admin Pages
import MasterDashboard from '../pages/admin/MasterDashboard';
import UserManagement from '../pages/admin/UserManagement';
import SecurityLogs from '../pages/admin/SecurityLogs';

// Coordinator Pages
import CoordDashboard from '../pages/coordinator/Dashboard';
import DataIngestion from '../pages/coordinator/DataIngestion';
import RoomManagement from '../pages/coordinator/RoomManagement';
import PreferenceEngine from '../pages/coordinator/PreferenceEngine';
import PreferenceApprovalBoard from '../pages/coordinator/PreferenceApprovalBoard';
import AllocationBoard from '../pages/coordinator/AllocationBoard';
import ExceptionHandler from '../pages/coordinator/ExceptionHandler';
import SeatingArrangement from '../pages/coordinator/SeatingArrangement';

// Faculty Pages
import FacultyDashboard from '../pages/faculty/Dashboard';
import Duties from '../pages/faculty/Duties';
import Preferences from '../pages/faculty/Preferences';

// HOD Pages
import HODDashboard from '../pages/hod/Dashboard';
import HODReview from '../pages/hod/Review';
import HODExceptions from '../pages/hod/Exceptions';
import MasterRoster from '../pages/hod/MasterRoster';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();

  // Redirect "/" to the role-specific dashboard
  const homeRedirect = () => {
    if (!user) return <Navigate to={ROUTES.LOGIN} replace />;
    if (user.role === 'admin') {
      return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
    }
    if (user.role === 'coordinator') {
      return <Navigate to={ROUTES.COORD_DASHBOARD} replace />;
    }
    if (user.role === 'hod' || user.role === 'dean') {
      return <Navigate to={ROUTES.HOD_DASHBOARD} replace />;
    }
    return <Navigate to={ROUTES.FACULTY_DASHBOARD} replace />;
  };

  return (
    <Routes>
      {/* Public */}
      <Route path={ROUTES.LOGIN} element={user ? homeRedirect() : <Login />} />
      <Route path={ROUTES.STUDENT_SCHEDULE} element={<StudentSchedule />} />

      {/* Home → redirect to role dashboard */}
      <Route path={ROUTES.HOME} element={homeRedirect()} />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard"     element={<MasterDashboard />} />
        <Route path="users"         element={<UserManagement />} />
        <Route path="logs"          element={<SecurityLogs />} />
      </Route>

      {/* Coordinator routes */}
      <Route
        path="/coordinator"
        element={
          <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard"        element={<CoordDashboard />} />
        <Route path="ingestion"        element={<DataIngestion />} />
        <Route path="rooms"            element={<RoomManagement />} />
        <Route path="preferences"      element={<PreferenceEngine />} />
        <Route path="preference-board" element={<PreferenceApprovalBoard />} />
        <Route path="allocation"       element={<AllocationBoard />} />
        <Route path="exceptions"       element={<ExceptionHandler />} />
        <Route path="seating"          element={<SeatingArrangement />} />
      </Route>

      {/* Faculty routes */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard"   element={<FacultyDashboard />} />
        <Route path="duties"      element={<Duties />} />
        <Route path="preferences" element={<Preferences />} />
      </Route>

      {/* HOD / Dean routes */}
      <Route
        path="/hod"
        element={
          <ProtectedRoute allowedRoles={['hod', 'dean', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard"   element={<HODDashboard />} />
        <Route path="review"      element={<HODReview />} />
        <Route path="exceptions"  element={<HODExceptions />} />
        <Route path="master-roster" element={<MasterRoster />} />
      </Route>

      {/* Catch-all */}
      <Route path={ROUTES.NOT_FOUND} element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
};

export default AppRoutes;
