import {
  Activity, AppWindow, BadgeCheck, Bell, Boxes, ChartNoAxesCombined, CircleHelp, LayoutDashboard,
  LogOut, Menu, Settings, Shield, Users, X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/applications', label: 'Applications', icon: AppWindow },
  { to: '/access', label: 'Access management', icon: Boxes },
  { to: '/reviews', label: 'Access reviews', icon: BadgeCheck },
  { to: '/risk', label: 'Risk analysis', icon: ChartNoAxesCombined },
  { to: '/activity', label: 'Activity logs', icon: Activity }
];

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [navigationError, setNavigationError] = useState('');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const currentPage = links.find((link) => link.to === location.pathname)?.label ?? (location.pathname === '/settings' ? 'Settings' : 'Access assurance');

  useEffect(() => {
    Promise.all([
      api.get('/access/reviews', { params: { status: 'pending', limit: 1 } }),
      api.get('/access/requests', { params: { status: 'pending', limit: 1 } })
    ]).then(([reviews, requests]) => {
      setPendingCount((reviews.data.pagination?.total ?? 0) + (requests.data.pagination?.total ?? 0));
    }).catch((error) => setNavigationError(error.message));
  }, []);

  async function handleLogout() {
    let logoutError;
    try {
      await logout();
    } catch (error) {
      logoutError = error.message;
    } finally {
      navigate('/login', { state: { logoutError } });
    }
  }

  return (
    <div className="app-shell">
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Shield size={19} strokeWidth={2.2} /></div>
          <span>ACCESS<span className="brand-light">AUDIT</span></span>
          <button className="sidebar-close" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={19} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switch"><span className="workspace-avatar">AA</span><span>Organization</span><span className="workspace-chevron">⌄</span></div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === 'Access reviews' && pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`} onClick={() => setMenuOpen(false)}><Settings size={18} /><span>Settings</span></NavLink>
          <button className="nav-link" onClick={() => window.open('https://github.com/Ree2612/AccessAudit', '_blank', 'noopener,noreferrer')}><CircleHelp size={18} /><span>Help & support</span></button>
          <div className="profile-card">
            <div className="profile-avatar">{user?.name?.slice(0, 1).toUpperCase() ?? 'A'}</div>
            <div className="profile-copy"><strong>{user?.name ?? 'Administrator'}</strong><span>{user?.role ?? 'admin'}</span></div>
            <button className="icon-button profile-logout" aria-label="Sign out" onClick={handleLogout}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
          <div className="breadcrumb"><span>IDENTITY GOVERNANCE</span><span className="breadcrumb-divider">/</span><strong>{currentPage}</strong></div>
          <div className="topbar-actions"><NavLink to="/reviews" className="icon-button notification-button" aria-label={`Open review queue${pendingCount ? `, ${pendingCount} pending items` : ''}`}><Bell size={18} />{pendingCount > 0 && <i />}</NavLink><div className="topbar-avatar" title={user?.name}>{user?.name?.slice(0, 1).toUpperCase() ?? 'A'}</div></div>
        </header>
        {navigationError && <div className="navigation-error" role="status">Review notification count unavailable: {navigationError}</div>}
        <main className="main-content"><Outlet /></main>
      </div>
    </div>
  );
}
