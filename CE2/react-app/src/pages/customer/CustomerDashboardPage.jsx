import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomerLayout from '../../layouts/CustomerLayout';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

function getDashboardStatusBadge(status) {
  const s = (status || 'pending').toLowerCase();
  switch (s) {
    case 'confirmed':
      return { badgeClass: 'badge-success', label: 'Confirmed' };
    case 'rejected':
      return { badgeClass: 'badge-danger', label: 'Rejected' };
    case 'cancelled':
      return { badgeClass: 'badge-secondary', label: 'Cancelled' };
    case 'pending':
    default:
      return { badgeClass: 'badge-warning', label: 'Pending' };
  }
}

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const customerId = user?.id || user?._id || 'USR_DEMO';
      const [propsRes, bookingsRes] = await Promise.all([
        ApiClient.getProperties(),
        ApiClient.getBookings({ customerId })
      ]);
      setProperties(Array.isArray(propsRes) ? propsRes : []);
      setBookings(Array.isArray(bookingsRes) ? bookingsRes : []);
    } catch {
      setProperties([]);
      setBookings([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    document.title = 'Customer Dashboard | DynamicRent';
    loadDashboard();
  }, [loadDashboard]);

  const availableCount = properties.filter(
    (p) => !p.status || p.status === 'available'
  ).length;
  const pendingCount = bookings.filter(
    (b) => (b.status || 'pending').toLowerCase() === 'pending'
  ).length;
  const confirmedCount = bookings.filter(
    (b) => (b.status || '').toLowerCase() === 'confirmed'
  ).length;
  const totalCount = bookings.length;

  const recent3 = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 3);

  return (
    <CustomerLayout
      title="Customer Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Customer'}`}
      footerLabel="Customer Dashboard"
    >
      {error && (
        <div
          id="customer-dashboard-error-banner"
          className="alert-banner alert-danger"
          style={{
            display: 'flex',
            marginBottom: '24px',
            padding: '14px 18px',
            borderRadius: '12px',
            background: '#fee2e2',
            border: '1px solid #f87171',
            color: '#991b1b',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <svg
              width="20"
              height="20"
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
            <span id="customer-dashboard-error-text" style={{ fontWeight: 500 }}>
              Unable to connect to the server. Please try again.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadDashboard}
            style={{
              background: 'white',
              borderColor: '#fca5a5',
              color: '#991b1b',
              padding: '4px 12px'
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Stat Summary Cards Grid */}
      <div
        className="stats-grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}
      >
        <div className="stat-card">
          <div className="stat-info">
            <h3>Available Properties</h3>
            <div className="stat-value" id="available-properties-count">
              {loading || error ? '--' : availableCount}
            </div>
            <div className="stat-subtext">Verified stays across India</div>
          </div>
          <div className="stat-icon">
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
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Pending Bookings</h3>
            <div
              className="stat-value"
              id="pending-bookings-count"
              style={{ color: '#b45309' }}
            >
              {loading || error ? '--' : pendingCount}
            </div>
            <div className="stat-subtext">Awaiting host review</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: 'var(--accent-amber-light)', color: 'var(--accent-amber)' }}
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
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Confirmed Bookings</h3>
            <div
              className="stat-value"
              id="confirmed-bookings-count"
              style={{ color: 'var(--primary-green-dark)' }}
            >
              {loading || error ? '--' : confirmedCount}
            </div>
            <div className="stat-subtext">Approved reservation stays</div>
          </div>
          <div className="stat-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Total Bookings</h3>
            <div className="stat-value" id="total-bookings-count">
              {loading || error ? '--' : totalCount}
            </div>
            <div className="stat-subtext">All submitted reservations</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: 'var(--accent-blue-light)', color: 'var(--accent-blue)' }}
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
          </div>
        </div>
      </div>

      {/* Recent Bookings Section */}
      <div className="card" style={{ marginBottom: '32px', padding: '26px 28px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.35rem', marginBottom: '4px' }}>Recent Bookings</h2>
            <p style={{ fontSize: '0.88rem' }}>
              Your latest reservation requests and status updates.
            </p>
          </div>
          <Link
            to="/customer/my-bookings"
            className="btn btn-outline btn-sm"
            id="view-all-bookings-btn"
          >
            <span>View All Bookings</span>
            <svg
              width="14"
              height="14"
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

        <div id="recent-bookings-container">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
              Loading reservations from server...
            </div>
          ) : error ? (
            <div
              className="dashboard-empty-recent"
              style={{ textAlign: 'center', padding: '24px' }}
            >
              <p style={{ color: '#991b1b', fontWeight: 500, marginBottom: '12px' }}>
                Unable to connect to the server. Please try again.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={loadDashboard}>
                Retry
              </button>
            </div>
          ) : recent3.length === 0 ? (
            <div className="dashboard-empty-recent">
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🏡</div>
              <h4 style={{ fontSize: '1.1rem', marginBottom: '4px' }}>No bookings yet.</h4>
              <p
                style={{
                  fontSize: '0.88rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '16px'
                }}
              >
                You haven&apos;t submitted any reservation requests yet. Start exploring verified
                properties!
              </p>
              <Link to="/customer/properties" className="btn btn-primary btn-sm">
                Explore Properties
              </Link>
            </div>
          ) : (
            <div className="recent-bookings-list">
              {recent3.map((booking) => {
                const statusInfo = getDashboardStatusBadge(booking.status);
                const nights =
                  DateUtils.calculateNights(booking.checkIn, booking.checkOut) ||
                  booking.nights ||
                  1;
                const datesText = `${DateUtils.formatDate(booking.checkIn)} → ${DateUtils.formatDate(
                  booking.checkOut
                )}`;
                const propName =
                  booking.propertyName ||
                  booking.propertyId?.title ||
                  booking.propertyId?.name ||
                  'Rental Property';
                const propImg =
                  booking.propertyImage ||
                  booking.propertyId?.image ||
                  PROPERTY_IMAGE_FALLBACK;

                return (
                  <div className="recent-booking-item" key={booking.id || booking._id}>
                    <div className="recent-booking-thumb">
                      <img
                        src={propImg}
                        alt={propName}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                        }}
                      />
                    </div>

                    <div className="recent-booking-info">
                      <div className="recent-booking-title-row">
                        <h4 className="recent-booking-title">{propName}</h4>
                        <span className={`badge ${statusInfo.badgeClass}`}>
                          {statusInfo.label}
                        </span>
                      </div>

                      <div className="recent-booking-meta">
                        <span>📅 {datesText}</span>
                        <span>
                          👥 {booking.guests || 1} Guests ({nights} Nights)
                        </span>
                        <strong className="recent-booking-price">
                          {formatINR(booking.totalPrice || 0)}
                        </strong>
                      </div>
                    </div>

                    <div className="recent-booking-action">
                      <Link to="/customer/my-bookings" className="btn btn-outline btn-sm">
                        Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Action Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          padding: '28px',
          background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
          borderColor: 'var(--primary-green-border)'
        }}
      >
        <div>
          <h3 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>
            Discover Your Next Stay with Dynamic Pricing
          </h3>
          <p style={{ fontSize: '0.92rem', maxWidth: '620px' }}>
            Browse verified accommodations across metropolitan hubs with demand-adjusted rates and
            instant booking requests.
          </p>
        </div>
        <Link
          to="/customer/properties"
          className="btn btn-primary btn-md"
          id="dashboard-explore-btn"
        >
          <span>Explore Properties</span>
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
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </Link>
      </div>
    </CustomerLayout>
  );
}

