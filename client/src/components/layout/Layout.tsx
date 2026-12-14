import { useState } from 'react';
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
      <aside className={`sidebar ${mobile ? 'mobile-open' : ''}`}>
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
        <div className="nav-caption">WORKSPACE</div>
        <nav>
          {links.map(([path, name, Icon], i) => (
            <NavLink
              onClick={() => setMobile(false)}
              key={path}
              to={path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''} ${i === 9 ? 'nav-divider' : ''}`
              }
              title={collapsed ? name : undefined}
            >
              <Icon size={19} />
              <span>{name}</span>
              {path === '/alerts' && !!summary.data?.data.unreadAlerts && (
                <b>{summary.data.data.unreadAlerts}</b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="demo-dot" />
          <div>
            Demonstration workspace<small>Simulated telemetry</small>
          </div>
        </div>
        <Button
          className="collapse-button"
          variant="ghost"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Toggle sidebar"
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
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <Button
              className="mobile-menu"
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
            <span className="environment-badge">DEMO DATA</span>
            <Link
              className="notification-button"
              to="/alerts"
              aria-label={`Notifications: ${summary.data?.data.unreadAlerts ?? 0} unread`}
            >
              <Bell size={20} />
              {!!summary.data?.data.unreadAlerts && <i>{summary.data.data.unreadAlerts}</i>}
            </Link>
            <div className="profile-wrapper">
              <button
                className="profile-button"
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
                <div className="profile-menu">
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
        <main>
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
