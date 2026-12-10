import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export default function OwnerLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.classList.add('owner-body');
    return () => {
      document.body.classList.remove('owner-body');
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const ownerName = user?.name || 'Demo Owner';
  const initials =
    ownerName
      .split(' ')
      .filter((n) => n.length > 0)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'O';

  return (
    <div className="owner-app-layout">
      <aside className={`owner-sidebar${mobileOpen ? ' mobile-open' : ''}`}>
        <div className="owner-sidebar-brand">
          <div className="owner-brand-icon">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <div>
            <div className="owner-brand-title">
              Dynamic<span>Rent</span>
            </div>
            <div className="owner-brand-sub">Property Management</div>
          </div>
        </div>

        <nav className="owner-sidebar-nav">
          <span className="owner-nav-heading">Main Navigation</span>

          <NavLink
            to="/owner/dashboard"
            className={({ isActive }) => `owner-sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/owner/properties"
            className={({ isActive }) => `owner-sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </svg>
            <span>Properties</span>
          </NavLink>

          <NavLink
            to="/owner/bookings"
            className={({ isActive }) => `owner-sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Bookings</span>
          </NavLink>

          <NavLink
            to="/owner/pricing"
            className={({ isActive }) => `owner-sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
            <span>Dynamic Pricing</span>
          </NavLink>

          <NavLink
            to="/owner/analytics"
            className={({ isActive }) => `owner-sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>Analytics</span>
          </NavLink>

          <NavLink
            to="/owner/price-history"
            className={({ isActive }) => `owner-sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 14 14" />
            </svg>
            <span>Price History</span>
          </NavLink>
        </nav>

        <div className="owner-sidebar-footer">
          <button type="button" className="owner-logout-btn" id="owner-logout-btn" onClick={handleLogout}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="owner-main-wrapper">
        <header className="owner-top-header">
          <div
            className="owner-header-left"
            style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
          >
            <button
              type="button"
              className="owner-menu-toggle-btn"
              aria-label="Toggle Navigation Menu"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div>
              <h1>{title}</h1>
              <p id="owner-welcome-text">{subtitle}</p>
            </div>
          </div>

          <div className="owner-header-right">
            <button
              type="button"
              className="header-action-btn"
              title="Notifications"
              aria-label="Notifications"
              onClick={() => toast.info('You have no unread notifications.')}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="header-notification-dot" />
            </button>

            <div className="owner-profile-chip">
              <div className="owner-avatar-circle" id="owner-avatar">
                {initials}
              </div>
              <div className="owner-profile-info">
                <span className="owner-profile-name" id="owner-name-display">
                  {ownerName}
                </span>
                <span className="owner-profile-role">Property Owner</span>
              </div>
            </div>
          </div>
        </header>

        <main className="owner-content-body">{children}</main>
      </div>
    </div>
  );
}

