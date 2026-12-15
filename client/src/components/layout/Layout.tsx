import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Sun,
  Zap,
  Boxes,
  MapPin,
  Users,
  FileChartColumn,
  Bell,
  Settings,
  CircleHelp,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import { useUser } from '../../features/auth/Auth';
import { api, queryClient, useApi } from '../../services/api';
import { Button } from '../ui/button';
import type { Dashboard } from '../../types';
import { toast } from 'sonner';
const links = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/performance', 'Performance', ChartNoAxesCombined],
  ['/plants', 'Solar Plant List', Sun],
  ['/consumption', 'Energy Consumption', Zap],
  ['/assets', 'Asset Management', Boxes],
  ['/sites', 'Sites & Projects', MapPin],
  ['/users', 'Users & Roles', Users],
  ['/reports', 'Reports', FileChartColumn],
  ['/alerts', 'Alerts & Notifications', Bell],
  ['/settings', 'Settings', Settings],
  ['/help', 'Support & Help', CircleHelp],
] as const;
export function Layout() {
  const user = useUser();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [profile, setProfile] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!profile) return;
    const dismiss = (event: PointerEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfile(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfile(false);
        profileRef.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [profile]);
  useEffect(() => {
    if (!mobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = sidebarRef.current;
    panel?.querySelector<HTMLButtonElement>('.mobile-close')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMobile(false); menuRef.current?.focus(); }
      if (event.key !== 'Tab') return;
      const items = Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter((el) => el.getClientRects().length);
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', keydown); };
  }, [mobile]);
  const location = useLocation();
  const navigate = useNavigate();
  const summary = useApi<Dashboard>('/dashboard', true, true);
  const current = links.find(([path]) => location.pathname.startsWith(path));
  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
      queryClient.clear();
      navigate('/login');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <div
      className={`app-shell ${collapsed ? 'is-collapsed' : ''} ${user.preferences?.compact ? 'compact' : ''}`}
    >
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside ref={sidebarRef} id="primary-navigation" aria-label="Primary navigation" className={`sidebar ${mobile ? 'mobile-open' : ''}`}>

        <Link to="/dashboard" className="brand">
          <img src="/aeternus_logo.png" alt="Aeternus Energy" className="brand-logo" />
        </Link>
        <button
          className="mobile-close"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        >
          <X />
        </button>
        <nav>
          {links.map(([path, name, Icon], i) => (
            <NavLink
              onClick={() => setMobile(false)}
              key={path}
              to={path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''} ${i === 9 ? 'nav-divider' : ''}`
              }
              title={name}
              aria-label={name}
            >
              <Icon size={19} />
              <span>{name}</span>
              {path === '/alerts' && !!summary.data?.data.unreadAlerts && (
                <b>{summary.data.data.unreadAlerts}</b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-account">
          <Link to="/settings" title="Account settings" aria-label="Account settings" onClick={() => setMobile(false)}>
            <span className="avatar" aria-hidden="true">{user.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
            <span className="account-name">{user.name}</span>
          </Link>
          <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={() => void logout()}><LogOut size={17} /></Button>
        </div>
        <Button
          className="collapse-button"
          variant="ghost"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          aria-controls="primary-navigation"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} />
          ) : (
            <>
              <PanelLeftClose size={18} />
              <span>Collapse sidebar</span>
            </>
          )}
        </Button>
      </aside>
      {mobile && (
        <button
          className="mobile-shade"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-shell" inert={mobile || undefined}>
        <header className="topbar">
          <div className="breadcrumbs">
            <Button
              ref={menuRef}
              className="mobile-menu"
              aria-expanded={mobile}
              aria-controls="primary-navigation"
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </Button>
            <span>Workspace</span>
            <ChevronRight size={13} />
            <strong>{current?.[1] ?? 'Plant details'}</strong>
          </div>
          <div className="topbar-actions">
            <span className="environment-badge">Simulated telemetry</span>
            <Link
              className="notification-button"
              to="/alerts"
              aria-label={`Notifications: ${summary.data?.data.unreadAlerts ?? 0} unread`}
            >
              <Bell size={20} />
              {!!summary.data?.data.unreadAlerts && <i>{summary.data.data.unreadAlerts}</i>}
            </Link>
            <div className="profile-wrapper" ref={profileRef}>
              <button
                className="profile-button"
                aria-label="Profile menu"
                title="Profile menu"
                aria-controls="profile-menu"
                onClick={() => setProfile(!profile)}
                aria-expanded={profile}
              >
                <span className="avatar">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </span>
                <span>
                  {user.name}
                  <small>{user.role === 'ADMIN' ? 'Administrator' : 'Read-only viewer'}</small>
                </span>
              </button>
              {profile && (
                <div className="profile-menu" id="profile-menu">
                  <Link to="/settings" onClick={() => setProfile(false)}>
                    <Settings size={16} /> Account settings
                  </Link>
                  <button onClick={() => void logout()}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <footer>
          <span>© {new Date().getFullYear()} Aeternus Energy</span>
          <span>All plants and readings are demonstration data.</span>
        </footer>
      </div>
    </div>
  );
}
