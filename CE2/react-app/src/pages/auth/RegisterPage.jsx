import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useAuth } from '../../hooks/useAuth';
import ValidationUtils from '../../utils/validation';

function EyeIcon({ open }) {
  return open ? (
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
  );
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    document.title = 'Register | DynamicRent';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setAlert(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const errors = {};

    if (!trimmedName) {
      errors.name = 'Name cannot be empty.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email cannot be empty.';
    } else if (!ValidationUtils.isValidEmail(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password cannot be empty.';
    } else if (password.length < 6) {
      errors.password = 'Password must contain at least 6 characters.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!role || (role !== 'customer' && role !== 'owner')) {
      setAlert({
        type: 'danger',
        message: 'Please select an account type (Customer or Owner).'
      });
    }

    if (Object.keys(errors).length > 0 || !role || (role !== 'customer' && role !== 'owner')) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
        role
      });

      setAlert({
        type: 'success',
        message: 'Account created successfully! Redirecting to login...'
      });
      setRedirecting(true);

      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1200);
    } catch (err) {
      setSubmitting(false);
      setRedirecting(false);
      const errorMsg = err.message || 'Registration failed. Please try again.';
      if (err.status === 409 || errorMsg.toLowerCase().includes('already registered')) {
        setFieldErrors({ email: 'This email is already registered.' });
        setAlert({
          type: 'danger',
          message: 'This email is already registered. Please sign in or use another email.'
        });
      } else {
        setAlert({ type: 'danger', message: errorMsg });
      }
    }
  };

  return (
    <>
      <header className="navbar">
        <div className="nav-container">
          <Logo to="/" />
          <div className="nav-actions">
            <Link to="/login" className="btn btn-secondary btn-sm">
              Sign In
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
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <line x1="20" y1="8" x2="20" y2="14" />
                <line x1="23" y1="11" x2="17" y2="11" />
              </svg>
            </div>
            <h1>Create an Account</h1>
            <p>Join DynamicRent to book stays or optimize your rental pricing</p>
          </div>

          <form id="register-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">I want to register as:</label>
              <div className="role-selector">
                <div className="role-option">
                  <input
                    type="radio"
                    id="reg-role-customer"
                    name="role"
                    value="customer"
                    checked={role === 'customer'}
                    onChange={() => setRole('customer')}
                  />
                  <label htmlFor="reg-role-customer" className="role-label">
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
                    id="reg-role-owner"
                    name="role"
                    value="owner"
                    checked={role === 'owner'}
                    onChange={() => setRole('owner')}
                  />
                  <label htmlFor="reg-role-owner" className="role-label">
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
              <label className="form-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                type="text"
                id="reg-name"
                className={`form-control${fieldErrors.name ? ' is-invalid' : ''}`}
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              {fieldErrors.name && (
                <span id="reg-name-error" className="field-error">
                  {fieldErrors.name}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">
                Email Address
              </label>
              <input
                type="email"
                id="reg-email"
                className={`form-control${fieldErrors.email ? ' is-invalid' : ''}`}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {fieldErrors.email && (
                <span id="reg-email-error" className="field-error">
                  {fieldErrors.email}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">
                Password
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="reg-password"
                  className={`form-control${fieldErrors.password ? ' is-invalid' : ''}`}
                  placeholder="Minimum 6 characters"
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
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              {fieldErrors.password && (
                <span id="reg-password-error" className="field-error">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm-password">
                Confirm Password
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="reg-confirm-password"
                  className={`form-control${fieldErrors.confirmPassword ? ' is-invalid' : ''}`}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  title="Show/Hide Password"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  <EyeIcon open={showConfirmPassword} />
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <span id="reg-confirm-password-error" className="field-error">
                  {fieldErrors.confirmPassword}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              id="register-submit-btn"
              disabled={submitting}
              style={{ marginTop: '10px' }}
            >
              {redirecting ? (
                <span>Redirecting...</span>
              ) : submitting ? (
                <span>Creating Account...</span>
              ) : (
                <span>Create Account</span>
              )}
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
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </form>

          <div className="auth-footer">
            Already have an account? <Link to="/login">Login</Link>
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

