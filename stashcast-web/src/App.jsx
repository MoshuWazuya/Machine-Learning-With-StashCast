import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  Package,
  Tags,
  FileUp,
  ShoppingCart,
  Settings as SettingsIcon,
  LogOut,
  PanelLeft,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { supabase } from './supabase';
import Dashboard from './Dashboard';
import Forecast from './Forecast';
import Inventory from './Inventory';
import MarkupConfig from './MarkupConfig';
import SalesImport from './SalesImport';
import POS from './POS';
import Settings from './Settings';
import Login from './Login';
import FloatingAI from './FloatingAI';
import './App.css';

// id -> route path. Page components keep calling onNavigate('inventory') etc.
const PAGES = {
  dashboard: { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  forecast: { path: '/forecast', label: 'Demand Forecast', icon: TrendingUp },
  inventory: { path: '/inventory', label: 'Inventory', icon: Package },
  markup: { path: '/markup', label: 'Markup Rules', icon: Tags },
  'sales-import': { path: '/sales-import', label: 'Sales Import', icon: FileUp },
  pos: { path: '/pos', label: 'POS / Sales', icon: ShoppingCart },
  settings: { path: '/settings', label: 'Settings', icon: SettingsIcon },
};

const MANAGER_NAV = [
  { label: 'Overview', items: ['dashboard', 'forecast', 'inventory'] },
  { label: 'Sales', items: ['pos', 'sales-import'] },
  { label: 'Pricing', items: ['markup'] },
  { label: 'Account', items: ['settings'] },
];

const SALESMAN_NAV = [
  { label: 'Sales', items: ['pos'] },
  { label: 'Account', items: ['settings'] },
];

const MOBILE_QUERY = '(max-width: 767px)';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return isMobile;
}

function ForecastRoute() {
  const [params] = useSearchParams();
  const product = params.get('product');
  return <Forecast key={product || 'all'} initialProduct={product} />;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem('stashcast_sidebar') === 'collapsed'
  );
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('stashcast_theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('stashcast_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('stashcast_sidebar', isCollapsed ? 'collapsed' : 'expanded');
  }, [isCollapsed]);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      setSession(session);
      setIsAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      if (event === 'SIGNED_OUT' || !nextSession) {
        setSession(null);
        setRole(null);
        setIsSidebarOpen(false);
        setIsAuthLoading(false);
        return;
      }

      setSession(nextSession);
      setIsAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const userEmail = session?.user?.email;

    if (!userEmail) {
      return;
    }

    async function loadRole() {
      const { data, error } = await supabase
        .from('Salesman')
        .select('role')
        .eq('email', userEmail)
        .single();

      if (!isMounted) return;

      if (error || !data) {
        console.error('Role lookup failed:', error);
        await handleLogout();
        return;
      }

      setRole(data.role);
    }

    loadRole();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.email]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsSidebarOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.getElementById('app-sidebar-close-btn')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [isSidebarOpen]);

  async function handleLogout() {
    setIsSidebarOpen(false);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      [localStorage, sessionStorage].forEach((store) => {
        Object.keys(store).forEach((key) => {
          if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
            store.removeItem(key);
          }
        });
      });

      setSession(null);
      setRole(null);
      navigate('/', { replace: true });
    }
  }

  const navigateTo = useCallback(
    (pageId, productName = null) => {
      const page = PAGES[pageId];
      if (!page) return;
      if (pageId === 'forecast' && productName) {
        navigate(`${page.path}?product=${encodeURIComponent(productName)}`);
      } else {
        navigate(page.path);
      }
      setIsSidebarOpen(false);
    },
    [navigate]
  );

  function handleSidebarToggle() {
    if (isMobile) setIsSidebarOpen((open) => !open);
    else setIsCollapsed((c) => !c);
  }

  if (isAuthLoading) {
    return (
      <div id="app-auth-loading" className="app-loading-screen" role="status">
        Checking session…
      </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  const activeRole = session?.user?.email ? role : null;

  if (!activeRole) {
    return (
      <div id="app-role-loading" className="app-loading-screen" role="status">
        Loading your workspace…
      </div>
    );
  }

  const isManager = activeRole === 'Manager';
  const navGroups = isManager ? MANAGER_NAV : SALESMAN_NAV;
  const homePath = isManager ? PAGES.dashboard.path : PAGES.pos.path;
  const currentPage = Object.values(PAGES).find((p) => location.pathname.startsWith(p.path));
  const currentTitle = currentPage?.label || 'StashCast';
  const showRail = !isMobile && isCollapsed;

  return (
    <div
      id="app-shell"
      data-collapsed={showRail ? 'true' : 'false'}
      data-mobile-open={isMobile && isSidebarOpen ? 'true' : 'false'}
    >
      {isMobile && isSidebarOpen && (
        <button
          id="app-sidebar-backdrop"
          type="button"
          tabIndex={-1}
          aria-label="Close menu"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        inert={isMobile && !isSidebarOpen ? true : undefined}
      >
        <div id="app-sidebar-header">
          <NavLink
            to={homePath}
            id="app-sidebar-brand"
            title="StashCast"
            onClick={() => isMobile && setIsSidebarOpen(false)}
          >
            <img src="/stashcast-logo.png" alt="" id="app-sidebar-logo" />
            <span id="app-sidebar-brand-text">
              <strong id="app-sidebar-title">StashCast</strong>
              <span id="app-sidebar-tagline">Inventory &amp; Forecasting</span>
            </span>
          </NavLink>
          {isMobile && (
            <button
              id="app-sidebar-close-btn"
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setIsSidebarOpen(false)}
              aria-label="Close menu"
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>

        <nav id="app-sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.label} className="app-nav-group">
              <div className="app-nav-group-label">{group.label}</div>
              <ul className="app-nav-list">
                {group.items.map((id) => {
                  const page = PAGES[id];
                  const Icon = page.icon;
                  return (
                    <li key={id}>
                      <NavLink
                        to={page.path}
                        id={`app-nav-${id}`}
                        className={({ isActive }) => `app-nav-item${isActive ? ' is-active' : ''}`}
                        title={showRail ? page.label : undefined}
                        onClick={() => isMobile && setIsSidebarOpen(false)}
                      >
                        <Icon aria-hidden="true" />
                        <span className="app-nav-label">{page.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div id="app-sidebar-footer">
          <div id="app-sidebar-user" title={session.user.email}>
            <span id="app-sidebar-avatar" aria-hidden="true">
              {session.user.email?.[0]?.toUpperCase() || '?'}
            </span>
            <span id="app-sidebar-user-text">
              <strong id="app-sidebar-user-email">{session.user.email}</strong>
              <span id="app-role-label">
                <span className="sr-only">Role: </span>
                <span id="app-role-value">{activeRole}</span>
              </span>
            </span>
          </div>
          <button
            id="app-sidebar-logout-btn"
            type="button"
            className="app-nav-item"
            onClick={handleLogout}
            title={showRail ? 'Sign out' : undefined}
          >
            <LogOut aria-hidden="true" />
            <span className="app-nav-label">Sign out</span>
          </button>
        </div>
      </aside>

      <div id="app-inset">
        <header id="app-header">
          <div id="app-header-left">
            <button
              id="app-menu-btn"
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={handleSidebarToggle}
              aria-label={isMobile ? 'Open menu' : isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={isMobile ? isSidebarOpen : !isCollapsed}
              aria-controls="app-sidebar"
            >
              <PanelLeft aria-hidden="true" />
            </button>
            <span className="separator-vertical" aria-hidden="true" />
            <h1 id="app-page-title">{currentTitle}</h1>
          </div>

          <div id="app-header-right">
            <button
              id="app-theme-toggle-btn"
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            >
              {theme === 'light' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main id="app-main">
          <Routes>
            <Route path="/" element={<Navigate to={homePath} replace />} />
            <Route path={PAGES.pos.path} element={<POS />} />
            <Route
              path={PAGES.settings.path}
              element={<Settings session={session} role={activeRole} theme={theme} onThemeChange={setTheme} />}
            />
            {isManager && (
              <>
                <Route path={PAGES.dashboard.path} element={<Dashboard onNavigate={navigateTo} />} />
                <Route path={PAGES.forecast.path} element={<ForecastRoute />} />
                <Route path={PAGES.inventory.path} element={<Inventory onNavigate={navigateTo} />} />
                <Route path={PAGES.markup.path} element={<MarkupConfig />} />
                <Route path={PAGES['sales-import'].path} element={<SalesImport />} />
              </>
            )}
            <Route path="*" element={<Navigate to={homePath} replace />} />
          </Routes>
        </main>
      </div>

      {isManager && <FloatingAI />}
    </div>
  );
}
