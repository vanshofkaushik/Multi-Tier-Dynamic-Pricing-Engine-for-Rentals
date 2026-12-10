import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomerLayout from '../../layouts/CustomerLayout';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

function getStatusBadgeInfo(status) {
  const s = String(status || 'pending').toLowerCase();
  switch (s) {
    case 'confirmed':
      return { badgeClass: 'badge-success', label: '🟢 Confirmed' };
    case 'rejected':
      return { badgeClass: 'badge-danger', label: '🔴 Rejected' };
    case 'cancelled':
      return { badgeClass: 'badge-secondary', label: '⚪ Cancelled' };
    case 'pending':
    default:
      return { badgeClass: 'badge-warning', label: '🟡 Pending' };
  }
}

export default function MyBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const customerId = user?.id || user?._id || 'USR_DEMO';
      const data = await ApiClient.getBookings({ customerId });
      const sorted = (Array.isArray(data) ? data : []).sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setBookings(sorted);
    } catch {
      setBookings([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    document.title = 'My Bookings | DynamicRent';
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    return bookings.filter(
      (b) => (b.status || 'Pending').toLowerCase() === statusFilter.toLowerCase()
    );
  }, [bookings, statusFilter]);

  const headingText = error
    ? 'Reservations Unavailable'
    : loading
      ? 'Loading Reservations...'
      : statusFilter === 'all'
        ? `All Reservations (${filteredBookings.length})`
        : `${statusFilter} Reservations (${filteredBookings.length} of ${bookings.length})`;

  return (
    <CustomerLayout
      title="My Bookings"
      subtitle="Track your active reservations, stay itineraries, and host approval status."
      footerLabel="Customer Booking Management"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.35rem' }} id="my-bookings-count-heading">
            {headingText}
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Review your pending requests and confirmed itineraries.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            id="status-filter"
            className="form-control"
            style={{ width: 'auto', minWidth: '150px', fontSize: '0.88rem', padding: '7px 12px' }}
            title="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <Link to="/customer/properties" className="btn btn-primary btn-sm">
            <span>+ Explore Properties</span>
          </Link>
        </div>
      </div>

      {loading && (
        <div id="loading-indicator" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '14px' }}>
            Loading your reservations from server...
          </p>
        </div>
      )}

      {!loading && error && (
        <div id="api-error-state" className="empty-state">
          <div
            className="empty-state-icon"
            style={{ background: '#fee2e2', color: '#dc2626' }}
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
          <h3 id="api-error-title" style={{ color: '#991b1b' }}>
            Unable to connect to the server. Please try again.
          </h3>
          <p
            id="api-error-message"
            style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}
          >
            Unable to connect to the server. Please try again.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadBookings}>
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && filteredBookings.length === 0 && (
        <div id="no-bookings-state" className="empty-state">
          <div className="empty-state-icon">
            <svg
              width="32"
              height="32"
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
          {bookings.length === 0 ? (
            <>
              <h3 id="no-bookings-title">You don&apos;t have any bookings yet.</h3>
              <p id="no-bookings-desc">
                Discover verified properties with transparent dynamic pricing and make your first
                reservation.
              </p>
              <Link
                to="/customer/properties"
                className="btn btn-primary btn-md"
                id="no-bookings-action-btn"
              >
                Explore Properties
              </Link>
            </>
          ) : (
            <>
              <h3 id="no-bookings-title">No {statusFilter} reservations found.</h3>
              <p id="no-bookings-desc">
                You do not have any reservations currently marked as {statusFilter}.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-md"
                id="no-bookings-action-btn"
                onClick={() => setStatusFilter('all')}
              >
                Show All Reservations
              </button>
            </>
          )}
        </div>
      )}

      {!loading && !error && filteredBookings.length > 0 && (
        <div id="bookings-list-container" className="bookings-grid">
          {filteredBookings.map((booking) => {
            const isPopulated = booking.propertyId && typeof booking.propertyId === 'object';
            const propObj = isPopulated ? booking.propertyId : null;
            const propId = (propObj ? propObj.id || propObj._id : booking.propertyId) || '';
            const propName =
              booking.propertyName || propObj?.name || propObj?.title || 'Rental Property';
            const propLocation =
              booking.propertyLocation || propObj?.location || 'Location not specified';
            const propImage =
              booking.propertyImage || propObj?.image || PROPERTY_IMAGE_FALLBACK;

            const nights =
              booking.checkIn && booking.checkOut
                ? DateUtils.calculateNights(booking.checkIn, booking.checkOut) || 1
                : booking.nights || 1;
            const dateRangeStr = `${DateUtils.formatDate(booking.checkIn)} → ${DateUtils.formatDate(
              booking.checkOut
            )}`;

            const totalPrice = Number(booking.totalPrice !== undefined ? booking.totalPrice : 0);
            const pricePerNight = Number(
              booking.pricePerNight !== undefined
                ? booking.pricePerNight
                : propObj?.pricePerNight !== undefined
                  ? propObj.pricePerNight
                  : nights > 0
                    ? Math.round(totalPrice / nights)
                    : 0
            );

            const statusInfo = getStatusBadgeInfo(booking.status);
            const guestCount = Number(booking.guests || 1);
            const displayId = String(booking.id || booking._id || 'BOOKING');
            const shortId = displayId.length > 10 ? displayId.slice(-8).toUpperCase() : displayId;
            const createdDateStr = booking.createdAt ? DateUtils.formatDate(booking.createdAt) : '';

            const viewPropertyLink = propId
              ? `/customer/property-details?id=${encodeURIComponent(propId)}`
              : '/customer/properties';

            return (
              <div
                className="card booking-item-card"
                id={`booking-card-${displayId}`}
                key={displayId}
              >
                <div className="booking-card-media">
                  <img
                    src={propImage}
                    alt={propName}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                    }}
                  />
                  <span className="booking-id-pill" title={`Booking ID: ${displayId}`}>
                    #{shortId}
                  </span>
                </div>

                <div className="booking-card-body">
                  <div className="booking-card-top">
                    <div>
                      <h3 className="booking-card-title">{propName}</h3>
                      <div className="booking-card-location">
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{propLocation}</span>
                      </div>
                    </div>
                    <div>
                      <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.label}</span>
                    </div>
                  </div>

                  <div className="booking-details-strip">
                    <div className="booking-detail-item">
                      <span className="detail-name">Stay Dates</span>
                      <strong className="detail-val">{dateRangeStr}</strong>
                    </div>
                    <div className="booking-detail-item">
                      <span className="detail-name">Duration &amp; Guests</span>
                      <strong className="detail-val">
                        {nights === 1 ? '1 Night' : `${nights} Nights`} •{' '}
                        {guestCount === 1 ? '1 Guest' : `${guestCount} Guests`}
                      </strong>
                    </div>
                    <div className="booking-detail-item">
                      <span className="detail-name">Rate Snapshot</span>
                      <strong className="detail-val">{formatINR(pricePerNight)}/night</strong>
                    </div>
                    <div className="booking-detail-item">
                      <span className="detail-name">Total Price</span>
                      <strong className="detail-val price-highlight">
                        {formatINR(totalPrice)}
                      </strong>
                    </div>
                  </div>

                  <div className="booking-card-footer">
                    <span className="booking-created-text">
                      {createdDateStr ? `Requested on ${createdDateStr}` : 'Reservation request'}
                    </span>
                    <Link to={viewPropertyLink} className="btn btn-outline btn-sm">
                      <span>View Property</span>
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
                </div>
              </div>
            );
          })}
        </div>
      )}
    </CustomerLayout>
  );
}

