import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useAuth } from '../../hooks/useAuth';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    document.title = 'Login | DynamicRent';
  }, []);

  const handleQuickFill = (demoEmail, demoRole) => {
    setEmail(demoEmail);
    setPassword('123456');
    setRole(demoRole);
    setAlert(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password || !role) {
      setAlert({
        type: 'danger',
        message: 'Please enter your email, password, and select your role.'
      });
      return;
    }

    setSubmitting(true);
    try {
      const sessionUser = await login({ email: trimmedEmail, password, role });
      setAlert({ type: 'success', message: 'Login successful! Redirecting...' });
      setRedirecting(true);

      setTimeout(() => {
        if (sessionUser.role === 'customer') {
          navigate('/customer/dashboard', { replace: true });
        } else if (sessionUser.role === 'owner') {
          navigate('/owner/dashboard', { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      }, 800);
    } catch (err) {
      setSubmitting(false);
      setRedirecting(false);
      setAlert({
        type: 'danger',
        message: err.message || 'Invalid email, password or role.'
      });
      setPassword('');
    }
  };

  return (
    <>
      <header className="navbar">
        <div className="nav-container">
          <Logo to="/" />
          <div className="nav-actions">
            <Link to="/register" className="btn btn-secondary btn-sm">
              Create Account
            </Link>
          </div>
        </div>
      </header>

      <main className="auth-wrapper">
        <div className="auth-container">
          {alert && (
            <div id="auth-alert-banner" className={`alert-banner alert-${alert.type}`}>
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
                {alert.type === 'success' ? (
                  <polyline points="20 6 9 17 4 12" />
                ) : (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </>
                )}
              </svg>
              <span>{alert.message}</span>
            </div>
          )}

          <div className="auth-header">
            <div className="logo-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <h1>Welcome Back</h1>
            <p>Sign in to access your portal and listings</p>
          </div>

          <form id="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Select Account Type</label>
              <div className="role-selector">
                <div className="role-option">
                  <input
                    type="radio"
                    id="role-customer"
                    name="role"
                    value="customer"
                    checked={role === 'customer'}
                    onChange={() => setRole('customer')}
                  />
                  <label htmlFor="role-customer" className="role-label">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    Customer
                  </label>
                </div>
                <div className="role-option">
                  <input
                    type="radio"
                    id="role-owner"
                    name="role"
                    value="owner"
                    checked={role === 'owner'}
                    onChange={() => setRole('owner')}
                  />
                  <label htmlFor="role-owner" className="role-label">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                    Owner
                  </label>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                type="email"
                id="login-email"
                className="form-control"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="login-password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  title="Show/Hide Password"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              id="login-submit-btn"
              disabled={submitting}
              style={{ marginTop: '10px' }}
            >
              {redirecting ? (
                <>
                  <span>Redirecting...</span>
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
                    <path d="M5 12h14" />
                    <path d="M12 5l7 7-7 7" />
                  </svg>
                </>
              ) : submitting ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Login</span>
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
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="demo-accounts-box">
            <h4>⚡ Demo Test Accounts</h4>
            <div className="demo-account-item">
              <div>
                <strong>Customer:</strong> <code>customer@dynamicrent.com</code> (123456)
              </div>
              <button
                type="button"
                className="demo-quick-btn"
                data-email="customer@dynamicrent.com"
                data-role="customer"
                onClick={() => handleQuickFill('customer@dynamicrent.com', 'customer')}
              >
                Use
              </button>
            </div>
            <div className="demo-account-item">
              <div>
                <strong>Owner:</strong> <code>owner@dynamicrent.com</code> (123456)
              </div>
              <button
                type="button"
                className="demo-quick-btn"
                data-email="owner@dynamicrent.com"
                data-role="owner"
                onClick={() => handleQuickFill('owner@dynamicrent.com', 'owner')}
              >
                Use
              </button>
            </div>
          </div>

          <div className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Create account</Link>
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link to="/" className="back-home">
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
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

