import { useCallback, useEffect, useMemo, useState } from 'react';
import OwnerLayout from '../../layouts/OwnerLayout';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

function getStatusBadge(status) {
  const s = (status || 'Pending').toLowerCase();
  switch (s) {
    case 'confirmed':
      return { className: 'badge-success', label: '🟢 Confirmed' };
    case 'rejected':
      return { className: 'badge-danger', label: '🔴 Rejected' };
    case 'cancelled':
      return { className: 'badge-neutral', label: '⚪ Cancelled' };
    case 'pending':
    default:
      return { className: 'badge-warning', label: '🟡 Pending' };
  }
}

function getCustomerDisplay(booking) {
  const custId = booking.customerId || '';
  const custName = booking.customerName || (custId ? `Guest (${custId})` : 'Guest');
  const custEmail = booking.customerEmail || (custId ? `ID: ${custId}` : '--');
  return { id: custId || 'N/A', name: custName, email: custEmail };
}

export default function OwnerBookingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const ownerId = user?.id || user?._id || 'OWN001';

  const [ownerProperties, setOwnerProperties] = useState([]);
  const [ownerBookings, setOwnerBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const propsRes = await ApiClient.getProperties({ ownerId });
      const props = (Array.isArray(propsRes) ? propsRes : []).filter(
        (p) => String(p.ownerId).trim() === String(ownerId).trim()
      );
      const propIds = new Set();
      props.forEach((p) => {
        if (p._id) propIds.add(String(p._id));
        if (p.id) propIds.add(String(p.id));
      });

      const rawBookings = await ApiClient.getBookings();
      const filteredBookings = (Array.isArray(rawBookings) ? rawBookings : []).filter((b) => {
        if (!b) return false;
        if (b.propertyId && typeof b.propertyId === 'object') {
          if (b.propertyId.ownerId && String(b.propertyId.ownerId).trim() === String(ownerId).trim()) {
            return true;
          }
          const pId = String(b.propertyId._id || b.propertyId.id || '');
          if (pId && propIds.has(pId)) return true;
        }
        if (typeof b.propertyId === 'string' && propIds.has(b.propertyId.trim())) return true;
        if (b.ownerId && String(b.ownerId).trim() === String(ownerId).trim()) return true;
        return false;
      });

      // Include any properties revealed via populated bookings
      const propsMap = new Map(props.map((p) => [String(p._id || p.id), p]));
      filteredBookings.forEach((b) => {
        if (b.propertyId && typeof b.propertyId === 'object') {
          const pId = String(b.propertyId._id || b.propertyId.id || '');
          if (pId && !propsMap.has(pId)) {
            propsMap.set(pId, b.propertyId);
          }
        }
      });

      setOwnerProperties(Array.from(propsMap.values()));
      setOwnerBookings(filteredBookings);
    } catch (err) {
      setOwnerBookings([]);
      const msg = err.message || 'Unable to connect to the server. Please try again.';
      setError(msg);
      toast.error('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [ownerId, toast]);

  useEffect(() => {
    document.title = 'Booking Requests | DynamicRent';
    loadBookings();
  }, [loadBookings]);

  const kpis = useMemo(() => {
    const pending = ownerBookings.filter(
      (b) => (b.status || 'Pending').toLowerCase() === 'pending'
    ).length;
    const confirmed = ownerBookings.filter(
      (b) => (b.status || '').toLowerCase() === 'confirmed'
    ).length;
    const rejected = ownerBookings.filter(
      (b) => (b.status || '').toLowerCase() === 'rejected'
    ).length;
    return { pending, confirmed, rejected, total: ownerBookings.length };
  }, [ownerBookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const statusVal = statusFilter.toLowerCase();

    const list = ownerBookings.filter((b) => {
      const bStatus = (b.status || 'Pending').toLowerCase();
      if (statusVal !== 'all' && bStatus !== statusVal) return false;

      if (propertyFilter !== 'all') {
        const bPropId =
          b.propertyId && typeof b.propertyId === 'object'
            ? String(b.propertyId._id || b.propertyId.id || '')
            : String(b.propertyId || '');
        if (bPropId !== propertyFilter) return false;
      }

      if (q) {
        const cust = getCustomerDisplay(b);
        const propTitle =
          (b.propertyId && (b.propertyId.title || b.propertyId.name)) || b.propertyName || '';
        const propLoc = (b.propertyId && b.propertyId.location) || b.propertyLocation || '';
        const bId = String(b._id || b.id || '').toLowerCase();
        const matches =
          cust.name.toLowerCase().includes(q) ||
          cust.email.toLowerCase().includes(q) ||
          cust.id.toLowerCase().includes(q) ||
          propTitle.toLowerCase().includes(q) ||
          propLoc.toLowerCase().includes(q) ||
          bId.includes(q);
        if (!matches) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortBy === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sortBy === 'price-high') return (b.totalPrice || 0) - (a.totalPrice || 0);
      if (sortBy === 'price-low') return (a.totalPrice || 0) - (b.totalPrice || 0);
      return 0;
    });

    return list;
  }, [ownerBookings, searchQuery, statusFilter, propertyFilter, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPropertyFilter('all');
    setSortBy('newest');
  };

  const handleConfirmBooking = async (bookingId) => {
    setUpdatingId(bookingId);
    try {
      await ApiClient.updateBookingStatus(bookingId, 'Confirmed');
      toast.success('Booking confirmed successfully!');
      setSelectedBooking(null);
      await loadBookings();
    } catch (err) {
      toast.error(err.message || 'Failed to confirm booking on the server.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRejectBooking = async () => {
    if (!rejectTarget) return;
    const bookingId = String(rejectTarget._id || rejectTarget.id);
    setUpdatingId(bookingId);
    try {
      await ApiClient.updateBookingStatus(bookingId, 'Rejected');
      setRejectTarget(null);
      setSelectedBooking(null);
      toast.success('Booking rejected successfully.');
      await loadBookings();
    } catch (err) {
      setRejectTarget(null);
      toast.error(err.message || 'Failed to reject booking on the server.');
    } finally {
      setUpdatingId(null);
    }
  };

  const emptyFilterTitle =
    statusFilter === 'pending'
      ? 'No pending booking requests.'
      : statusFilter === 'confirmed'
        ? 'No confirmed bookings found.'
        : statusFilter === 'rejected'
          ? 'No rejected bookings found.'
          : 'No bookings match your filters.';

  return (
    <OwnerLayout title="Booking Requests" subtitle="Manage customer booking requests.">
      {/* 4 Summary KPI Cards */}
      <div
        className="owner-kpi-grid"
        style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '24px' }}
      >
        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Pending Requests</span>
            <div className="kpi-icon-wrap amber">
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
          <div className="kpi-value" id="stat-pending-count" style={{ color: '#b45309' }}>
            {loading || error ? '--' : kpis.pending}
          </div>
          <div className="kpi-subtext">Action required</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Confirmed Stays</span>
            <div className="kpi-icon-wrap">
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
          <div
            className="kpi-value"
            id="stat-confirmed-count"
            style={{ color: 'var(--primary-dark)' }}
          >
            {loading || error ? '--' : kpis.confirmed}
          </div>
          <div className="kpi-subtext">Active guest stays</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Rejected Requests</span>
            <div className="kpi-icon-wrap red">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
          </div>
          <div className="kpi-value" id="stat-rejected-count" style={{ color: 'var(--danger)' }}>
            {loading || error ? '--' : kpis.rejected}
          </div>
          <div className="kpi-subtext">Declined requests</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Submissions</span>
            <div className="kpi-icon-wrap blue">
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
          <div className="kpi-value" id="stat-total-count">
            {loading || error ? '--' : kpis.total}
          </div>
          <div className="kpi-subtext">All historical requests</div>
        </div>
      </div>

      {/* Search & Filter Card */}
      <div className="filter-card">
        <div className="search-row" style={{ marginBottom: '14px' }}>
          <div className="search-input-wrapper">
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
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              id="owner-search-input"
              className="form-control"
              placeholder="Search customer, email, property, or booking ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div
          className="filter-grid"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label
              className="form-label"
              htmlFor="owner-status-filter"
              style={{ fontSize: '0.78rem' }}
            >
              Status
            </label>
            <select
              id="owner-status-filter"
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Only</option>
              <option value="confirmed">Confirmed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label
              className="form-label"
              htmlFor="owner-property-filter"
              style={{ fontSize: '0.78rem' }}
            >
              Property
            </label>
            <select
              id="owner-property-filter"
              className="form-control"
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
            >
              <option value="all">All Properties</option>
              {ownerProperties.map((prop) => {
                const pId = String(prop._id || prop.id);
                return (
                  <option key={pId} value={pId}>
                    {prop.title || prop.name || 'Untitled Property'}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label
              className="form-label"
              htmlFor="owner-sort-select"
              style={{ fontSize: '0.78rem' }}
            >
              Sort By
            </label>
            <select
              id="owner-sort-select"
              className="form-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price-high">Total Price: High to Low</option>
              <option value="price-low">Total Price: Low to High</option>
            </select>
          </div>
        </div>

        <div className="filter-actions">
          <span className="filter-results-count" id="filter-results-count">
            {error
              ? 'Server connection unavailable'
              : loading
                ? 'Loading requests...'
                : filteredBookings.length === 1
                  ? 'Showing 1 request'
                  : `Showing ${filteredBookings.length} requests`}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            id="owner-reset-filters"
            onClick={resetFilters}
          >
            Reset Filters
          </button>
        </div>
      </div>

      {loading && (
        <div id="owner-loading-state" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '14px' }}>
            Loading booking requests from server...
          </p>
        </div>
      )}

      {!loading && error && (
        <div id="owner-api-error-state" className="empty-state">
          <div className="empty-state-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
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
          <h3 id="owner-api-error-title" style={{ color: '#991b1b' }}>
            Unable to connect to the server. Please try again.
          </h3>
          <p
            id="owner-api-error-message"
            style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}
          >
            {error}
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadBookings}>
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && ownerBookings.length === 0 && (
        <div id="owner-no-bookings" className="empty-state">
          <div className="empty-state-icon">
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
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
          <h3>No booking requests yet.</h3>
          <p>
            When customers reserve stays at your properties, their requests will appear here for
            your review and confirmation.
          </p>
        </div>
      )}

      {!loading && !error && ownerBookings.length > 0 && filteredBookings.length === 0 && (
        <div id="owner-no-filtered-bookings" className="empty-state">
          <div
            className="empty-state-icon"
            style={{ background: 'var(--surface-subtle)', color: 'var(--text-secondary)' }}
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
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <h3 id="empty-filter-title">{emptyFilterTitle}</h3>
          <p>Try resetting the status, property, or search criteria to view more records.</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
            Reset All Filters
          </button>
        </div>
      )}

      {!loading && !error && filteredBookings.length > 0 && (
        <div id="owner-bookings-container" className="requests-grid">
          {filteredBookings.map((booking) => {
            const bookingId = String(booking._id || booking.id || '');
            const shortId = bookingId.length > 8 ? bookingId.slice(-6).toUpperCase() : bookingId;
            const prop =
              booking.propertyId && typeof booking.propertyId === 'object'
                ? booking.propertyId
                : null;
            const propTitle =
              (prop && (prop.title || prop.name)) || booking.propertyName || 'Property Reservation';
            const propImage =
              (prop && prop.image) || booking.propertyImage || PROPERTY_IMAGE_FALLBACK;
            const propLocation = (prop && prop.location) || booking.propertyLocation || '';

            const nights =
              DateUtils.calculateNights(booking.checkIn, booking.checkOut) || booking.nights || 1;
            const datesText = `${DateUtils.formatDate(booking.checkIn)} → ${DateUtils.formatDate(
              booking.checkOut
            )}`;
            const pricePerNight =
              (prop && prop.pricePerNight) ||
              booking.pricePerNight ||
              (nights > 0 ? Math.round((booking.totalPrice || 0) / nights) : 0);

            const cust = getCustomerDisplay(booking);
            const rawStatus = booking.status || 'Pending';
            const status = rawStatus.toLowerCase();
            const statusBadge = getStatusBadge(rawStatus);
            const isUpdating = updatingId === bookingId;

            return (
              <div className="card request-card" id={`request-${bookingId}`} key={bookingId}>
                <div className="request-card-hero">
                  <img
                    src={propImage}
                    alt={propTitle}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                    }}
                  />
                  <span className="request-id-badge" title={`MongoDB Booking ID: ${bookingId}`}>
                    #{shortId}
                  </span>
                </div>

                <div className="request-content">
                  <div className="request-header">
                    <div>
                      <h3 className="request-property-title">{propTitle}</h3>
                      {propLocation && (
                        <div
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--text-secondary)',
                            marginBottom: '4px'
                          }}
                        >
                          📍 {propLocation}
                        </div>
                      )}
                      <div className="request-customer-info">
                        <span>
                          👤 {cust.name}{' '}
                          <small style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                            ({cust.id})
                          </small>
                        </span>
                        <span className="request-email">✉ {cust.email}</span>
                      </div>
                    </div>
                    <div>
                      <span className={`badge ${statusBadge.className}`}>{statusBadge.label}</span>
                    </div>
                  </div>

                  <div className="request-meta-grid">
                    <div>
                      <div className="request-meta-label">Stay Dates</div>
                      <div className="request-meta-val">{datesText}</div>
                    </div>
                    <div>
                      <div className="request-meta-label">Stay Details</div>
                      <div className="request-meta-val">
                        {booking.guests || 1} Guests • {nights} Nights
                      </div>
                    </div>
                    <div>
                      <div className="request-meta-label">Rate Snapshot</div>
                      <div className="request-meta-val">{formatINR(pricePerNight)} / night</div>
                    </div>
                    <div>
                      <div className="request-meta-label">Total Payout</div>
                      <div className="request-meta-val price-highlight">
                        {formatINR(booking.totalPrice || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="request-footer">
                    <span className="request-created-at">
                      Requested on {DateUtils.formatDate(booking.createdAt)}
                    </span>
                    <div className="request-actions-strip">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={isUpdating}
                        onClick={() => setSelectedBooking(booking)}
                      >
                        View Details
                      </button>

                      {status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={isUpdating}
                            onClick={() => handleConfirmBooking(bookingId)}
                          >
                            {isUpdating ? 'Confirming...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isUpdating}
                            onClick={() => setRejectTarget(booking)}
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {status === 'confirmed' && (
                        <span
                          className="badge badge-success"
                          style={{
                            padding: '8px 14px',
                            textTransform: 'none',
                            fontSize: '0.86rem',
                            fontWeight: 600
                          }}
                        >
                          ✓ Confirmed
                        </span>
                      )}

                      {status === 'rejected' && (
                        <span
                          className="badge badge-danger"
                          style={{
                            padding: '8px 14px',
                            textTransform: 'none',
                            fontSize: '0.86rem',
                            fontWeight: 600
                          }}
                        >
                          ✕ Rejected
                        </span>
                      )}

                      {status === 'cancelled' && (
                        <span
                          className="badge badge-neutral"
                          style={{
                            padding: '8px 14px',
                            textTransform: 'none',
                            fontSize: '0.86rem',
                            fontWeight: 600
                          }}
                        >
                          ⚪ Cancelled
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div id="owner-booking-details-modal" className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: '580px', textAlign: 'left' }}>
            {(() => {
              const b = selectedBooking;
              const bId = String(b._id || b.id || '');
              const shortId = bId.length > 8 ? bId.slice(-6).toUpperCase() : bId;
              const prop = b.propertyId && typeof b.propertyId === 'object' ? b.propertyId : null;
              const propTitle =
                (prop && (prop.title || prop.name)) || b.propertyName || 'Property Reservation';
              const propLocation =
                (prop && prop.location) || b.propertyLocation || 'Location unavailable';
              const cust = getCustomerDisplay(b);
              const nights =
                DateUtils.calculateNights(b.checkIn, b.checkOut) || b.nights || 1;
              const pricePerNight =
                (prop && prop.pricePerNight) ||
                b.pricePerNight ||
                (nights > 0 ? Math.round((b.totalPrice || 0) / nights) : 0);
              const status = (b.status || 'Pending').toLowerCase();
              const badge = getStatusBadge(b.status);

              return (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '16px'
                    }}
                  >
                    <div>
                      <span
                        className="badge badge-primary"
                        id="modal-booking-id"
                        title={`MongoDB ID: ${bId}`}
                        style={{ marginBottom: '6px' }}
                      >
                        #{shortId}
                      </span>
                      <h2
                        style={{
                          fontSize: '1.35rem',
                          margin: '0 0 2px 0',
                          fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                        }}
                        id="modal-property-name"
                      >
                        {propTitle}
                      </h2>
                      <div
                        style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}
                        id="modal-property-location"
                      >
                        📍 {propLocation}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelectedBooking(null)}
                      style={{ padding: '4px 8px', borderRadius: '50%' }}
                    >
                      ✕
                    </button>
                  </div>

                  <div className="success-details-box" style={{ marginBottom: '18px' }}>
                    <div className="success-detail-row">
                      <span className="detail-label">Guest Customer</span>
                      <strong className="detail-value" id="modal-customer-name">
                        {cust.name}
                      </strong>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Customer ID</span>
                      <span className="detail-value" id="modal-customer-id">
                        {cust.id}
                      </span>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Contact Email</span>
                      <span className="detail-value" id="modal-customer-email">
                        {cust.email}
                      </span>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Stay Window</span>
                      <span className="detail-value" id="modal-dates">
                        {DateUtils.formatDate(b.checkIn)} → {DateUtils.formatDate(b.checkOut)}
                      </span>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Duration &amp; Occupancy</span>
                      <span className="detail-value" id="modal-nights-guests">
                        {nights === 1 ? '1 Night' : `${nights} Nights`} •{' '}
                        {(b.guests || 1) === 1 ? '1 Guest' : `${b.guests} Guests`}
                      </span>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Nightly Rate</span>
                      <span className="detail-value" id="modal-rate">
                        {formatINR(pricePerNight)} / night
                      </span>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Subtotal</span>
                      <span className="detail-value" id="modal-subtotal">
                        {formatINR(b.totalPrice || 0)}
                      </span>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Total Booking Amount</span>
                      <strong className="detail-value price-highlight" id="modal-total-price">
                        {formatINR(b.totalPrice || 0)}
                      </strong>
                    </div>
                    <div className="success-detail-row">
                      <span className="detail-label">Requested On</span>
                      <span className="detail-value" id="modal-created-at">
                        {DateUtils.formatDate(b.createdAt)}
                      </span>
                    </div>
                    <div
                      className="success-detail-row"
                      style={{ borderBottom: 'none', paddingBottom: 0 }}
                    >
                      <span className="detail-label">Current Status</span>
                      <span className={`badge ${badge.className}`} id="modal-status-badge">
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  <div
                    id="modal-action-bar"
                    style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}
                  >
                    {status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedBooking(null)}
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setRejectTarget(b)}
                        >
                          Reject Request
                        </button>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          disabled={updatingId === bId}
                          onClick={() => handleConfirmBooking(bId)}
                        >
                          {updatingId === bId ? 'Confirming...' : 'Confirm Booking'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedBooking(null)}
                      >
                        Close
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Rejection Confirmation Modal */}
      {rejectTarget && (
        <div id="owner-reject-confirm-modal" className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: '440px', textAlign: 'center' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: 'var(--danger-light)',
                color: 'var(--danger)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                margin: '0 auto 16px'
              }}
            >
              ⚠
            </div>
            <h3
              style={{
                fontSize: '1.2rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                margin: '0 0 8px 0',
                fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
              }}
            >
              Reject Booking Request?
            </h3>
            <p
              style={{
                fontSize: '0.88rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
                margin: '0 0 20px 0'
              }}
            >
              Are you sure you want to decline this reservation request for{' '}
              <strong id="reject-modal-customer-name" style={{ color: 'var(--text-primary)' }}>
                {getCustomerDisplay(rejectTarget).name} (
                {rejectTarget.propertyId?.title ||
                  rejectTarget.propertyId?.name ||
                  rejectTarget.propertyName ||
                  'Property'}
                )
              </strong>
              ? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={Boolean(updatingId)}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                id="btn-modal-confirm-reject"
                disabled={Boolean(updatingId)}
                onClick={handleRejectBooking}
              >
                {updatingId ? 'Rejecting...' : 'Reject Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}

