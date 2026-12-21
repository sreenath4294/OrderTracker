import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { PAGES } from './utils/access';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import PlaceholderPage from './pages/PlaceholderPage';

// Build step in which each page is implemented. Placeholders are replaced step by step.
const PLANNED_STEP = {
  products: 2,
  customers: 2,
  settings: 2,
  vehicles: 3,
  routes: 3,
  staff: 3,
  orders: 4,
  routeRuns: 6,
  payments: 7,
};

function pageElement(page) {
  if (page.key === 'dashboard') return <DashboardPage />;
  return <PlaceholderPage title={page.label} step={PLANNED_STEP[page.key]} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPasswordPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {PAGES.map((page) => (
              <Route
                key={page.key}
                path={page.path}
                element={<ProtectedRoute roles={page.roles}>{pageElement(page)}</ProtectedRoute>}
              />
            ))}
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}