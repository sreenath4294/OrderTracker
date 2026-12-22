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
import VehiclesPage from './pages/VehiclesPage';
import VehicleFormPage from './pages/VehicleFormPage';
import RoutesPage from './pages/RoutesPage';
import RouteFormPage from './pages/RouteFormPage';
import StaffPage from './pages/StaffPage';
import StaffFormPage from './pages/StaffFormPage';
import OrdersPage from './pages/OrdersPage';
import OrderFormPage from './pages/OrderFormPage';
import OrderDetailPage from './pages/OrderDetailPage';
import RouteRunsPage from './pages/RouteRunsPage';
import RouteRunFormPage from './pages/RouteRunFormPage';
import RouteRunDetailPage from './pages/RouteRunDetailPage';
import PaymentsPage from './pages/PaymentsPage';
import CustomerAccountPage from './pages/CustomerAccountPage';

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
    { path: '/customers/:customerId/account', element: <CustomerAccountPage /> },
  ],
  vehicles: [
    { path: '/vehicles', element: <VehiclesPage /> },
    { path: '/vehicles/new', element: <VehicleFormPage /> },
    { path: '/vehicles/:vehicleId', element: <VehicleFormPage /> },
  ],
  routes: [
    { path: '/routes', element: <RoutesPage /> },
    { path: '/routes/new', element: <RouteFormPage /> },
    { path: '/routes/:routeId', element: <RouteFormPage /> },
  ],
  orders: [
    { path: '/orders', element: <OrdersPage /> },
    { path: '/orders/new', element: <OrderFormPage /> },
    { path: '/orders/:orderId', element: <OrderDetailPage /> },
    { path: '/orders/:orderId/edit', element: <OrderFormPage /> },
  ],
  routeRuns: [
    { path: '/route-runs', element: <RouteRunsPage /> },
    { path: '/route-runs/new', element: <RouteRunFormPage /> },
    { path: '/route-runs/:runId', element: <RouteRunDetailPage /> },
    { path: '/route-runs/:runId/edit', element: <RouteRunFormPage /> },
  ],
  payments: [{ path: '/payments', element: <PaymentsPage /> }],
  staff: [
    { path: '/staff', element: <StaffPage /> },
    { path: '/staff/new', element: <StaffFormPage /> },
    { path: '/staff/:staffId', element: <StaffFormPage /> },
  ],
};

// Build step in which each remaining page is implemented.
const PLANNED_STEP = {};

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
                  element={
                    // key makes React start fresh when moving between e.g. /orders/new and an edit page
                    <ProtectedRoute key={route.path} roles={page.roles}>
                      {route.element}
                    </ProtectedRoute>
                  }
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
