// Roles and page access. Pure data and functions, no Firebase or React.

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  OFFICE: 'office',
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN]: 'Admin',
  [ROLES.OFFICE]: 'Office',
});

const ALL_ROLES = Object.freeze([ROLES.ADMIN, ROLES.OFFICE]);
const ADMIN_ONLY = Object.freeze([ROLES.ADMIN]);

// Every page in the app, in menu order, with the roles allowed to open it.
export const PAGES = Object.freeze([
  { key: 'dashboard', path: '/', label: 'Dashboard', roles: ALL_ROLES },
  { key: 'orders', path: '/orders', label: 'Orders', roles: ALL_ROLES },
  { key: 'routeRuns', path: '/route-runs', label: 'Route runs', roles: ALL_ROLES },
  { key: 'payments', path: '/payments', label: 'Payments', roles: ALL_ROLES },
  { key: 'customers', path: '/customers', label: 'Customers', roles: ALL_ROLES },
  { key: 'products', path: '/products', label: 'Products', roles: ALL_ROLES },
  { key: 'routes', path: '/routes', label: 'Routes', roles: ALL_ROLES },
  { key: 'vehicles', path: '/vehicles', label: 'Vehicles', roles: ADMIN_ONLY },
  { key: 'staff', path: '/staff', label: 'Staff', roles: ADMIN_ONLY },
  { key: 'settings', path: '/settings', label: 'Settings', roles: ADMIN_ONLY },
]);

export function isValidRole(role) {
  return ALL_ROLES.includes(role);
}

export function canAccess(role, allowedRoles) {
  return isValidRole(role) && Array.isArray(allowedRoles) && allowedRoles.includes(role);
}

export function pagesForRole(role) {
  return PAGES.filter((page) => canAccess(role, page.roles));
}

// Finds the page a URL belongs to, e.g. "/orders/abc" -> Orders.
export function findPageByPath(pathname) {
  if (pathname === '/') return PAGES.find((page) => page.path === '/');
  return PAGES.filter((page) => page.path !== '/')
    .filter((page) => pathname === page.path || pathname.startsWith(`${page.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

// The page one level up: /orders/abc/edit -> /orders/abc, /orders/abc -> /orders, /orders -> /
export function parentPath(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  parts.pop();
  return `/${parts.join('/')}`;
}
