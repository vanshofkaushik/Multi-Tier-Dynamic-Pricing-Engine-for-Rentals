import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../../components/Logo';
import PropertyCard from '../../components/PropertyCard';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';

export default function HomePage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isCustomer = user?.role?.toLowerCase() === 'customer';
  const isOwner = user?.role?.toLowerCase() === 'owner';
  const isLoggedIn = isCustomer || isOwner;

  const propertiesRoute = isCustomer
    ? '/customer/properties'
    : isOwner
      ? '/owner/properties'
      : '/login';

  const loadLandingProperties = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const list = await ApiClient.getProperties();
      setProperties(Array.isArray(list) ? list.slice(0, 4) : []);
    } catch {
      setProperties([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'DynamicRent | Smart Property Rental & Dynamic Pricing';
    loadLandingProperties();
  }, [loadLandingProperties]);

  return (
    <>
      <header className="navbar">
        <div className="nav-container">
          <Logo to="/" id="nav-brand" />

          <ul className={`nav-links${mobileMenuOpen ? ' mobile-open' : ''}`}>
            <li>
              <Link to="/" className="nav-link active" onClick={() => setMobileMenuOpen(false)}>
                Home
              </Link>
            </li>
            <li>
              <Link
                to={propertiesRoute}
                className="nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Properties
              </Link>
            </li>
            <li>
              <a
                href="#about"
                className="nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                About
              </a>
            </li>
          </ul>

          <div className="nav-actions">
            {isLoggedIn ? (
              <>
                <Link
                  to={isCustomer ? '/customer/dashboard' : '/owner/dashboard'}
                  className="btn btn-primary"
                  id="nav-login-btn"
                >
                  {isCustomer ? 'Dashboard' : 'Owner Cockpit'}
                </Link>
                <Link
                  to={isCustomer ? '/customer/my-bookings' : '/owner/pricing'}
                  className="btn btn-secondary"
                  id="nav-register-btn"
                >
                  {isCustomer ? 'My Bookings' : 'Pricing Cockpit'}
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary" id="nav-login-btn">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary" id="nav-register-btn">
                  Register
                </Link>
              </>
            )}

            <button
              type="button"
              className="customer-menu-toggle-btn"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="section" style={{ paddingTop: '30px', paddingBottom: '50px' }}>
          <div className="container">
            <div className="hero-container">
              <div className="hero-left">
                <span className="badge badge-primary" style={{ marginBottom: '16px' }}>
                  ⚡ SMART PROPERTY RENTAL
                </span>
                <h1 style={{ marginBottom: '18px', lineHeight: 1.18 }}>
                  Find Your Perfect Stay.
                  <br />
                  <span className="logo-highlight">Price It Smarter.</span>
                </h1>
                <p
                  style={{
                    fontSize: '1.15rem',
                    lineHeight: 1.65,
                    marginBottom: '32px',
                    color: 'var(--text-secondary)'
                  }}
                >
                  Discover quality properties and make smarter rental decisions with demand-based
                  dynamic pricing.
                </p>
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                  <Link
                    to={propertiesRoute}
                    className="btn btn-primary btn-lg"
                    id="hero-explore-btn"
                  >
                    <span>Explore Properties</span>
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
                  </Link>
                  <Link
                    to="/register"
                    className="btn btn-secondary btn-lg"
                    id="hero-get-started-btn"
                  >
                    <span>Get Started</span>
                  </Link>
                </div>
              </div>

              <div className="hero-right">
                <div className="hero-image-wrapper">
                  <img
                    src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80"
                    alt="Modern Luxury Villa Exterior"
                    loading="eager"
                  />
                </div>

                <div className="hero-floating-card">
                  <div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        fontWeight: 700
                      }}
                    >
                      Starting from
                    </div>
                    <div className="price-tag">
                      ₹2,999{' '}
                      <span
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 500,
                          color: 'var(--text-secondary)'
                        }}
                      >
                        / night
                      </span>
                    </div>
                  </div>
                  <div className="rating-badge">
                    <span>★</span> 4.8
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: Why Choose DynamicRent? */}
        <section
          className="section"
          id="about"
          style={{
            background: 'var(--surface-secondary)',
            borderTop: '1px solid var(--border)',
            borderBottom: '1px solid var(--border)'
          }}
        >
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 46px' }}>
              <span className="badge badge-primary" style={{ marginBottom: '10px' }}>
                Why Us
              </span>
              <h2>Why Choose DynamicRent?</h2>
              <p style={{ marginTop: '8px' }}>
                A smarter rental marketplace built for guest transparency and owner yield.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '26px'
              }}
            >
              <div className="card">
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    background: 'var(--primary-green-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary-green-dark)',
                    marginBottom: '20px'
                  }}
                >
                  <svg
                    width="26"
                    height="26"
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
                </div>
                <h3>1. Find Better Properties</h3>
                <p style={{ marginTop: '10px', fontSize: '0.95rem' }}>
                  Hand-picked and verified apartments, villas, and modern residences with authentic
                  guest ratings and amenities.
                </p>
              </div>

              <div className="card">
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    background: 'var(--primary-green-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary-green-dark)',
                    marginBottom: '20px'
                  }}
                >
                  <svg
                    width="26"
                    height="26"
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
                </div>
                <h3>2. Smart Pricing</h3>
                <p style={{ marginTop: '10px', fontSize: '0.95rem' }}>
                  Dynamic algorithm factors in live seasonality, occupancy rates, and market demand
                  for optimal fair pricing.
                </p>
              </div>

              <div className="card">
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    background: 'var(--primary-green-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary-green-dark)',
                    marginBottom: '20px'
                  }}
                >
                  <svg
                    width="26"
                    height="26"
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
                </div>
                <h3>3. Easy Booking</h3>
                <p style={{ marginTop: '10px', fontSize: '0.95rem' }}>
                  Seamless date selection, instant transparent price breakdowns, and straightforward
                  host request management.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Featured Properties */}
        <section className="section">
          <div className="container">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                marginBottom: '38px',
                flexWrap: 'wrap',
                gap: '16px'
              }}
            >
              <div>
                <span className="badge badge-primary" style={{ marginBottom: '8px' }}>
                  Top Stays
                </span>
                <h2>Featured Properties</h2>
                <p style={{ marginTop: '6px' }}>
                  Explore popular demo rental properties available across major cities.
                </p>
              </div>
              <Link to={propertiesRoute} className="btn btn-secondary btn-sm">
                Explore All Properties →
              </Link>
            </div>

            {error && (
              <div
                id="landing-backend-error-state"
                className="empty-state"
                style={{
                  textAlign: 'center',
                  padding: '48px 20px',
                  background: 'var(--card-background, #ffffff)',
                  borderRadius: '16px',
                  border: '1px solid var(--border, #e2e8f0)',
                  margin: '20px 0'
                }}
              >
                <div
                  className="empty-state-icon"
                  style={{
                    background: '#fee2e2',
                    color: '#dc2626',
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px'
                  }}
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <h3 style={{ color: '#991b1b', marginBottom: '8px' }}>
                  Unable to connect to the server. Please try again.
                </h3>
                <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}>
                  Property listings cannot be loaded because the DynamicRent backend server is
                  currently offline or unreachable.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={loadLandingProperties}
                >
                  Retry Connection
                </button>
              </div>
            )}

            {!error && loading && (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                Loading featured properties...
              </div>
            )}

            {!error && !loading && properties.length === 0 && (
              <p
                style={{
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  padding: '40px'
                }}
              >
                No properties are currently available.
              </p>
            )}

            {!error && !loading && properties.length > 0 && (
              <div className="properties-grid" id="featured-properties-grid">
                {properties.map((p) => {
                  const pId = p.id || p._id;
                  const cardHref = isCustomer
                    ? `/customer/property-details?id=${pId}`
                    : isOwner
                      ? '/owner/properties'
                      : '/login';
                  return (
                    <PropertyCard
                      key={pId}
                      property={p}
                      variant="landing"
                      viewHref={cardHref}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 3: How DynamicRent Works */}
        <section
          className="section"
          style={{
            background: 'var(--surface-secondary)',
            borderTop: '1px solid var(--border)'
          }}
        >
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 30px' }}>
              <span className="badge badge-primary" style={{ marginBottom: '10px' }}>
                Process
              </span>
              <h2>How DynamicRent Works</h2>
              <p style={{ marginTop: '8px' }}>
                A straightforward three-step experience for guests and owners.
              </p>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <div className="step-number">01</div>
                <h3>Search</h3>
                <p style={{ marginTop: '8px', fontSize: '0.95rem' }}>
                  Find a property that fits your needs. Filter by location, guest capacity, and
                  budget.
                </p>
              </div>

              <div className="step-card">
                <div className="step-number">02</div>
                <h3>Book</h3>
                <p style={{ marginTop: '8px', fontSize: '0.95rem' }}>
                  Select your dates and request a booking. Get instant breakdown calculations.
                </p>
              </div>

              <div className="step-card">
                <div className="step-number">03</div>
                <h3>Smart Pricing</h3>
                <p style={{ marginTop: '8px', fontSize: '0.95rem' }}>
                  Owners can use demand-based pricing recommendations to maximize their rental
                  yield.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: For Property Owners */}
        <section className="section">
          <div className="container">
            <div className="owner-banner">
              <div style={{ maxWidth: '640px' }}>
                <span
                  className="badge badge-success"
                  style={{
                    background: '#ffffff',
                    color: 'var(--primary-green-dark)',
                    marginBottom: '14px'
                  }}
                >
                  Owner Portal
                </span>
                <h2 style={{ fontSize: '2.1rem', color: '#064e3b', marginBottom: '12px' }}>
                  Manage Your Properties Smarter
                </h2>
                <p style={{ color: '#065f46', fontSize: '1.05rem', lineHeight: 1.6 }}>
                  Track bookings, monitor demand and get dynamic pricing recommendations.
                </p>
              </div>
              <div>
                <Link
                  to={isOwner ? '/owner/dashboard' : '/login'}
                  className="btn btn-primary btn-lg"
                  style={{ background: 'var(--primary-green-dark)', whiteSpace: 'nowrap' }}
                >
                  <span>Owner Dashboard</span>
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
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: Statistics */}
        <section className="section" style={{ paddingTop: '10px', paddingBottom: '70px' }}>
          <div className="container">
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
              <span
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  fontWeight: 700
                }}
              >
                Demo platform statistics
              </span>
            </div>

            <div className="stats-bar-grid">
              <div className="stat-box">
                <div className="stat-number">500+</div>
                <div className="stat-label">Properties</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">1,200+</div>
                <div className="stat-label">Bookings</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">98%</div>
                <div className="stat-label">Customer Satisfaction</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">24/7</div>
                <div className="stat-label">Support</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="logo">
                <div className="logo-icon">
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
                </div>
                <span>
                  Dynamic<span className="logo-highlight">Rent</span>
                </span>
              </div>
              <p>
                Smart property rentals with demand-based dynamic pricing for hosts and travelers.
              </p>
            </div>

            <div className="footer-col">
              <h4>Quick Links</h4>
              <ul className="footer-links">
                <li>
                  <Link to="/">Home</Link>
                </li>
                <li>
                  <Link to="/login">Login</Link>
                </li>
                <li>
                  <Link to="/register">Register</Link>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>For Customers</h4>
              <ul className="footer-links">
                <li>
                  <Link to={isCustomer ? '/customer/properties' : '/login'}>Properties</Link>
                </li>
                <li>
                  <Link to={isCustomer ? '/customer/my-bookings' : '/login'}>Bookings</Link>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>For Owners</h4>
              <ul className="footer-links">
                <li>
                  <Link to={isOwner ? '/owner/dashboard' : '/login'}>Dashboard</Link>
                </li>
                <li>
                  <Link to={isOwner ? '/owner/pricing' : '/login'}>Pricing</Link>
                </li>
                <li>
                  <Link to={isOwner ? '/owner/analytics' : '/login'}>Analytics</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 DynamicRent. All rights reserved.</span>
            <span>Smart Rental & Dynamic Pricing Platform</span>
          </div>
        </div>
      </footer>
    </>
  );
}

