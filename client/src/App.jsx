import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import LoadingState from './components/LoadingState.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

const AccessPage = lazy(() => import('./pages/AccessPage.jsx'));
const ActivityPage = lazy(() => import('./pages/ActivityPage.jsx'));
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const EmployeesPage = lazy(() => import('./pages/EmployeesPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage.jsx'));
const RiskPage = lazy(() => import('./pages/RiskPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingState label="Loading workspace…" />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="employees" element={<EmployeesPage />} />
              <Route path="applications" element={<ApplicationsPage />} />
              <Route path="access" element={<AccessPage />} />
              <Route path="reviews" element={<ReviewsPage />} />
              <Route path="risk" element={<RiskPage />} />
              <Route path="activity" element={<ActivityPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
