import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useGoBack } from '../hooks/useGoBack';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSidebarPreference } from '../hooks/useSidebarPreference';
import { SettingsProvider } from '../hooks/useSettings';
import { findPageByPath, pagesForRole, parentPath, ROLE_LABELS, ROLES } from '../utils/access';
import AppLogo from './AppLogo';
import OfflineBanner from './OfflineBanner';

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Pin: filled when the menu is kept open.
function PinIcon({ filled = false }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path
        d="M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6zM12 14v7"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// App name on the right of the header. Tapping it goes to the home page.
function HeaderBrand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1 hover:bg-cold-light" aria-label="Frozen Orders home">
      <AppLogo className="h-6 w-6" />
      <span className="text-sm font-bold">Frozen Orders</span>
    </Link>
  );
}

function NavList({ pages }) {
  return (
    <ul className="flex-1 overflow-y-auto py-2">
      {pages.map((page) => (
        <li key={page.key}>
          <NavLink
            to={page.path}
            end={page.path === '/'}
            className={({ isActive }) =>
              `flex min-h-touch items-center border-l-4 px-4 text-lg ${
                isActive ? 'border-glacier bg-frost font-semibold text-cold' : 'border-transparent text-ink hover:bg-frost'
              }`
            }
          >
            {page.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function UserBlock({ profile, onSignOut }) {
  return (
    <div className="pb-safe border-t border-rime px-4 pt-4">
      <p className="font-semibold">{profile.name || profile.email}</p>
      <p className="text-sm text-slate-600">{ROLE_LABELS[profile.role]}</p>
      <button type="button" className="btn btn-secondary mt-3 w-full" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  );
}

export default function Layout() {
  const { profile, logout } = useAuth();
  const location = useLocation();
  const goBack = useGoBack();
  const { pinned, setPinned } = useSidebarPreference();
  const wide = useMediaQuery('(min-width: 768px)');
  const [menuOpen, setMenuOpen] = useState(false);

  const pages = pagesForRole(profile.role);
  const currentPage = findPageByPath(location.pathname);
  const isSubPage = Boolean(currentPage) && location.pathname !== currentPage.path;
  // The side menu stays open only when pinned and the screen is wide enough.
  const sidebarShown = pinned && wide;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen || sidebarShown) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [menuOpen, sidebarShown]);

  const header = (
    <header className="pt-safe sticky top-0 z-20 bg-cold text-white">
      <div className="flex h-14 items-center gap-1 px-1">
        {isSubPage ? (
          <button
            type="button"
            className="icon-btn hover:bg-cold-light"
            onClick={() => goBack(parentPath(location.pathname))}
            aria-label="Back"
          >
            <BackIcon />
          </button>
        ) : (
          !sidebarShown && (
            <button
              type="button"
              className="icon-btn hover:bg-cold-light"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <MenuIcon />
            </button>
          )
        )}
        <h1 className="min-w-0 flex-1 truncate pl-1 text-xl font-semibold">{currentPage?.label ?? 'Frozen Orders'}</h1>
        <HeaderBrand />
      </div>
      <OfflineBanner />
    </header>
  );

  return (
    <SettingsProvider isAdmin={profile.role === ROLES.ADMIN}>
      <div className="flex min-h-dvh">
        {sidebarShown && (
          <aside className="pt-safe sticky top-0 flex h-dvh w-64 shrink-0 flex-col border-r border-rime bg-white">
            <div className="flex h-14 items-center justify-between border-b border-rime pl-4 pr-1">
              <div className="flex items-center gap-2 text-cold">
                <AppLogo className="h-7 w-7" />
                <span className="text-lg font-bold">Frozen Orders</span>
              </div>
              <button
                type="button"
                className="icon-btn text-cold hover:bg-frost"
                onClick={() => setPinned(false)}
                aria-label="Unpin menu"
                title="Unpin menu"
              >
                <PinIcon filled />
              </button>
            </div>
            <NavList pages={pages} />
            <UserBlock profile={profile} onSignOut={logout} />
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {header}
          <main className="pb-safe mx-auto w-full max-w-3xl flex-1 px-4 pt-4">
            <Outlet />
          </main>
        </div>

        {menuOpen && !sidebarShown && (
          <div className="fixed inset-0 z-30" role="dialog" aria-modal="true" aria-label="Menu">
            <button
              type="button"
              className="absolute inset-0 h-full w-full cursor-default bg-ink/50"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            />
            <nav className="pt-safe absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-rime pl-4 pr-1">
                <div className="flex items-center gap-2 text-cold">
                  <AppLogo className="h-7 w-7" />
                  <span className="text-lg font-bold">Frozen Orders</span>
                </div>
                <div className="flex items-center">
                  {wide && (
                    <button
                      type="button"
                      className="icon-btn text-cold hover:bg-frost"
                      onClick={() => setPinned(true)}
                      aria-label="Keep menu open"
                      title="Keep menu open"
                    >
                      <PinIcon />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn text-ink hover:bg-frost"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close menu"
                  >
                    <CloseIcon />
                  </button>
                </div>
              </div>
              <NavList pages={pages} />
              <UserBlock profile={profile} onSignOut={logout} />
            </nav>
          </div>
        )}
      </div>
    </SettingsProvider>
  );
}
