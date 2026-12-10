import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

export default function CustomerLayout({
  title,
  subtitle,
  backLink = null,
  footerLabel = 'Customer Portal',
  mainMaxWidth,
  children
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isPropertiesActive =
    location.pathname.startsWith('/customer/properties') ||
    location.pathname.startsWith('/customer/property-details');

  return (
    <>
      <header className="navbar">
        <div className="nav-container">
          <Logo to="/customer/dashboard" />

          <div className="nav-actions">
            <span className="badge badge-primary" id="nav-user-badge">
              {user ? `${user.name} (${String(user.role).toUpperCase()})` : 'Customer Mode'}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-logout"
              id="cust-logout-btn"
              onClick={handleLogout}
            >
              <svg
                width="16"
                height="16"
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
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="portal-header">
        <div className="container">
          <div className="portal-title-row">
            <div>
              {backLink && (
                <div style={{ marginBottom: '6px' }}>
                  <Link
                    to={backLink.to}
                    style={{
                      fontSize: '0.88rem',
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontWeight: 600
                    }}
                  >
                    {backLink.label}
                  </Link>
                </div>
              )}
              <h1 id={backLink?.id ? undefined : 'page-header-title'}>{title}</h1>
              {subtitle && <p id="user-greeting-name">{subtitle}</p>}
            </div>

            <nav className="portal-nav">
              <NavLink
                to="/customer/dashboard"
                className={({ isActive }) => `portal-nav-item${isActive ? ' active' : ''}`}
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
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                Dashboard
              </NavLink>
              <Link
                to="/customer/properties"
                className={`portal-nav-item${isPropertiesActive ? ' active' : ''}`}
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
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                </svg>
                Properties
              </Link>
              <NavLink
                to="/customer/my-bookings"
                className={({ isActive }) => `portal-nav-item${isActive ? ' active' : ''}`}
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
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                My Bookings
              </NavLink>
            </nav>
          </div>
        </div>
      </div>

      <main
        className="container"
        style={{
          marginBottom: '60px',
          ...(mainMaxWidth ? { maxWidth: mainMaxWidth } : {})
        }}
      >
        {children}
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-bottom" style={{ borderTop: 'none', paddingTop: 0 }}>
            <span>© 2026 DynamicRent Platform. All rights reserved.</span>
            <span>{footerLabel}</span>
          </div>
        </div>
      </footer>
    </>
  );
}

