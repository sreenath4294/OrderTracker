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
import SettingsPage from './pages/SettingsPage';
import ProductsPage from './pages/ProductsPage';
import ProductFormPage from './pages/ProductFormPage';
import CustomersPage from './pages/CustomersPage';
import CustomerFormPage from './pages/CustomerFormPage';

// Routes for each page in PAGES (utils/access.js). Every route inherits that page's allowed roles.
const PAGE_ROUTES = {
  dashboard: [{ path: '/', element: <DashboardPage /> }],
  settings: [{ path: '/settings', element: <SettingsPage /> }],
  products: [
    { path: '/products', element: <ProductsPage /> },
    { path: '/products/new', element: <ProductFormPage /> },
    { path: '/products/:productId', element: <ProductFormPage /> },
  ],
  customers: [
    { path: '/customers', element: <CustomersPage /> },
    { path: '/customers/new', element: <CustomerFormPage /> },
    { path: '/customers/:customerId', element: <CustomerFormPage /> },
  ],
};

// Build step in which each remaining page is implemented.
const PLANNED_STEP = {
  vehicles: 3,
  routes: 3,
  staff: 3,
  orders: 4,
  routeRuns: 6,
  payments: 7,
};

function routesFor(page) {
  return (
    PAGE_ROUTES[page.key] ?? [
      { path: page.path, element: <PlaceholderPage title={page.label} step={PLANNED_STEP[page.key]} /> },
    ]
  );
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
            {PAGES.flatMap((page) =>
              routesFor(page).map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={<ProtectedRoute roles={page.roles}>{route.element}</ProtectedRoute>}
                />
              )),
            )}
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
