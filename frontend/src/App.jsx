import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import WelcomePage from './pages/WelcomePage';
import InternDashboard from './pages/intern/InternDashboard';
import DailyWorkLogPage from './pages/intern/DailyWorkLogPage';
import ActivityFormPage from './pages/intern/ActivityFormPage';
import ActivityDetailPage from './pages/intern/ActivityDetailPage';
import ProjectsPage from './pages/intern/ProjectsPage';
import ProjectDetailPage from './pages/intern/ProjectDetailPage';
import DeliverablesPage from './pages/intern/DeliverablesPage';
import ProfilePage from './pages/intern/ProfilePage';
import ReportsPage from './pages/shared/ReportsPage';
import NotificationsPage from './pages/shared/NotificationsPage';
import DirectorDashboard from './pages/director/DirectorDashboard';
import InternsPage from './pages/director/InternsPage';
import InternDetailPage from './pages/director/InternDetailPage';
import ActivityMonitoringPage from './pages/director/ActivityMonitoringPage';
import DeliverablesReviewPage from './pages/director/DeliverablesReviewPage';
import AdministrationPage from './pages/director/AdministrationPage';
import SettingsPage from './pages/director/SettingsPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'DIRECTOR' ? '/director' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
          <Route path="/register" element={<Navigate to="/dashboard" replace />} />

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Intern & Shared Routes */}
            <Route path="/dashboard" element={<InternDashboard />} />
            <Route path="/work-log" element={<ProtectedRoute allowedRoles={['INTERN']}><DailyWorkLogPage /></ProtectedRoute>} />
            <Route path="/activities/new" element={<ProtectedRoute allowedRoles={['INTERN']}><ActivityFormPage /></ProtectedRoute>} />
            <Route path="/activities/:id" element={<ActivityDetailPage />} />
            <Route path="/activities/:id/edit" element={<ActivityFormPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/deliverables" element={<ProtectedRoute allowedRoles={['INTERN']}><DeliverablesPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProtectedRoute allowedRoles={['INTERN']}><ProfilePage /></ProtectedRoute>} />

            {/* Director Routes */}
            <Route path="/director" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><DirectorDashboard /></ProtectedRoute>} />
            <Route path="/director/interns" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><InternsPage /></ProtectedRoute>} />
            <Route path="/director/interns/:id" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><InternDetailPage /></ProtectedRoute>} />
            <Route path="/director/activities" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><ActivityMonitoringPage /></ProtectedRoute>} />
            <Route path="/director/deliverables" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><DeliverablesReviewPage /></ProtectedRoute>} />
            <Route path="/director/admin" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><AdministrationPage /></ProtectedRoute>} />
            <Route path="/director/settings" element={<ProtectedRoute allowedRoles={['DIRECTOR']}><SettingsPage /></ProtectedRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
