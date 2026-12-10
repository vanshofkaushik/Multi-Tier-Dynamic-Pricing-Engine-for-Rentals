import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OwnerLayout from '../../layouts/OwnerLayout';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import OccupancyEngine from '../../utils/occupancyEngine';
import DemandEngine from '../../utils/demandEngine';
import PricingEngine from '../../utils/pricingEngine';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [ownerProperties, setOwnerProperties] = useState([]);
  const [ownerBookings, setOwnerBookings] = useState([]);

  const ownerId = user?.id || user?._id || 'OWN001';

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [fetchedProps, fetchedBookings] = await Promise.all([
        ApiClient.getProperties({ ownerId }),
        ApiClient.getBookings()
      ]);

      const props = Array.isArray(fetchedProps)
        ? fetchedProps.filter((p) => String(p.ownerId).trim() === String(ownerId).trim())
        : [];
      const propIds = new Set(props.map((p) => String(p._id || p.id)));

      const bookings = (Array.isArray(fetchedBookings) ? fetchedBookings : []).filter((b) => {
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

      setOwnerProperties(props);
      setOwnerBookings(bookings);
    } catch {
      setOwnerProperties([]);
      setOwnerBookings([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    document.title = 'Owner Dashboard | DynamicRent';
    loadDashboard();
  }, [loadDashboard]);

  const totalProperties = ownerProperties.length;
  const totalRequests = ownerBookings.length;
  const pendingRequests = ownerBookings.filter(
    (b) => (b.status || 'pending').toLowerCase() === 'pending'
  ).length;
  const confirmedBookings = ownerBookings.filter(
    (b) => (b.status || '').toLowerCase() === 'confirmed'
  ).length;
  const totalRevenue = ownerBookings
    .filter((b) => (b.status || '').toLowerCase() === 'confirmed')
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  const occupancyStats = OccupancyEngine.calculateOverallOwnerOccupancy(
    ownerProperties,
    ownerBookings
  );

  const recent5 = [...ownerBookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  return (
    <OwnerLayout
      title="Owner Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Owner'} — Real-time occupancy tracking, market demand scoring, and revenue performance.`}
    >
      {error && (
        <div
          id="owner-dashboard-error-banner"
          style={{
            display: 'flex',
            background: '#fee2e2',
            border: '1px solid #f87171',
            borderRadius: '8px',
            padding: '14px 18px',
            marginBottom: '20px',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#dc2626"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span
              id="owner-dashboard-error-text"
              style={{ color: '#991b1b', fontWeight: 500, fontSize: '0.92rem' }}
            >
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

      {/* 5 Key KPI Statistics Cards */}
      <div className="owner-kpi-grid">
        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Properties</span>
            <div className="kpi-icon-wrap">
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
            </div>
          </div>
          <div className="kpi-value" id="kpi-total-properties">
            {loading || error ? '--' : totalProperties}
          </div>
          <div className="kpi-subtext">Your active properties</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Booking Requests</span>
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
          <div className="kpi-value" style={{ color: '#b45309' }} id="kpi-total-requests">
            {loading || error ? '--' : totalRequests}
          </div>
          <div className="kpi-subtext" id="kpi-pending-subtext">
            {error ? 'Server unavailable' : `${pendingRequests} pending review`}
          </div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Confirmed Bookings</span>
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
            style={{ color: 'var(--primary-dark)' }}
            id="kpi-confirmed-bookings"
          >
            {loading || error ? '--' : confirmedBookings}
          </div>
          <div className="kpi-subtext">Approved reservations</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Revenue</span>
            <div className="kpi-icon-wrap">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--primary-dark)' }} id="kpi-total-revenue">
            {loading || error ? '--' : formatINR(totalRevenue)}
          </div>
          <div className="kpi-subtext">Confirmed stays only</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Occupancy Rate</span>
            <div className="kpi-icon-wrap blue">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 20V10" />
                <path d="M12 20V4" />
                <path d="M6 20v-4" />
              </svg>
            </div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--info)' }} id="kpi-overall-occupancy">
            {loading || error ? '--' : `${occupancyStats.overallOccupancyRate}%`}
          </div>
          <div className="kpi-subtext" id="kpi-occupancy-subtext">
            {error
              ? 'Server unavailable'
              : `${occupancyStats.monthName} ${occupancyStats.year} portfolio`}
          </div>
        </div>
      </div>

      {/* Occupancy Overview Widget */}
      <div className="occupancy-overview-card">
        <div className="occupancy-card-header">
          <div className="occupancy-header-info">
            <h3 id="occupancy-card-title">
              {error
                ? 'Portfolio Occupancy'
                : `${occupancyStats.monthName} ${occupancyStats.year} Portfolio Occupancy`}
            </h3>
            <p id="occupancy-card-subtitle">
              Calculated strictly from confirmed reservations across your properties for the current
              month.
            </p>
          </div>
          <div className="occupancy-rate-display">
            <span className="occupancy-large-percent" id="occupancy-headline-rate">
              {loading || error ? '--' : `${occupancyStats.overallOccupancyRate}%`}
            </span>
            <span className="occupancy-percent-label">Occupied</span>
          </div>
        </div>

        <div className="occupancy-bar-container">
          <div
            className="occupancy-bar-fill"
            id="occupancy-progress-bar"
            style={{
              width: `${
                loading || error ? 0 : Math.min(100, occupancyStats.overallOccupancyRate)
              }%`
            }}
          />
        </div>

        <div className="occupancy-metrics-strip">
          <div className="occ-metric-item">
            <span className="occ-metric-label">Occupied Nights</span>
            <span className="occ-metric-value" id="occ-occupied-nights">
              {loading || error ? '--' : `${occupancyStats.totalOccupiedNights} Nights`}
            </span>
          </div>
          <div className="occ-metric-item">
            <span className="occ-metric-label">Total Capacity</span>
            <span className="occ-metric-value" id="occ-total-nights">
              {loading || error ? '--' : `${occupancyStats.totalAvailableNights} Nights`}
            </span>
          </div>
          <div className="occ-metric-item">
            <span className="occ-metric-label">Confirmed Stays</span>
            <span className="occ-metric-value" id="occ-confirmed-count">
              {loading || error ? '--' : `${confirmedBookings} Stays`}
            </span>
          </div>
          <div className="occ-metric-item">
            <span className="occ-metric-label">Active Listings</span>
            <span className="occ-metric-value" id="occ-properties-count">
              {loading || error ? '--' : `${totalProperties} Listings`}
            </span>
          </div>
        </div>
      </div>

      {/* Demand Engine Notice Banner */}
      <div className="engine-notice-banner">
        <div className="engine-notice-text">
          <span style={{ fontSize: '1.25rem' }}>⚡</span>
          <div>
            <strong>Dynamic Demand Engine Active:</strong>{' '}
            <span>Demand is based on occupancy, confirmed bookings and recent booking activity.</span>
          </div>
        </div>
        <span className="engine-notice-badge">SaaS Intelligence</span>
      </div>

      {/* Analytics Snapshot Widget */}
      <div
        className="owner-table-card"
        style={{
          padding: '18px 24px',
          marginBottom: '28px',
          background: 'linear-gradient(135deg, var(--surface) 0%, var(--primary-subtle) 100%)',
          border: '1px solid var(--primary-border)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className="kpi-icon-wrap" style={{ width: '44px', height: '44px' }}>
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
            </div>
            <div>
              <div
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Performance &amp; Revenue Analytics
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Real-time occupancy benchmarks, revenue trends, and dynamic pricing metrics.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/owner/analytics" className="btn btn-primary btn-sm">
              View Full Analytics →
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Booking Requests Table */}
      <div className="section-header-row">
        <div>
          <h2 className="section-title">Recent Booking Requests</h2>
          <p className="section-subtitle">
            Latest reservation requests submitted by customers for your listings.
          </p>
        </div>
        <Link to="/owner/bookings" className="btn btn-primary btn-sm">
          <span>Manage All Bookings</span>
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

      <div className="owner-table-card">
        <div className="owner-table-wrapper">
          <table className="owner-table" id="dashboard-recent-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Customer</th>
                <th>Dates</th>
                <th>Guests</th>
                <th>Amount</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody id="dashboard-recent-tbody">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}
                  >
                    Loading requests from server...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px 20px', color: '#991b1b' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '12px' }}>
                      Unable to connect to the server. Please try again.
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={loadDashboard}>
                      Retry
                    </button>
                  </td>
                </tr>
              ) : recent5.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: '36px 20px',
                      color: 'var(--text-secondary)'
                    }}
                  >
                    <div style={{ fontSize: '1.6rem', marginBottom: '6px' }}>📬</div>
                    <div
                      style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}
                    >
                      No booking requests yet.
                    </div>
                    <div
                      style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}
                    >
                      When guests submit reservation requests, they will appear in this table.
                    </div>
                  </td>
                </tr>
              ) : (
                recent5.map((b) => {
                  const nights =
                    DateUtils.calculateNights(b.checkIn, b.checkOut) || b.nights || 1;
                  const datesText = `${DateUtils.formatDate(b.checkIn)} → ${DateUtils.formatDate(
                    b.checkOut
                  )}`;
                  const status = (b.status || 'pending').toLowerCase();
                  let badgeClass = 'badge-warning';
                  let badgeText = 'Pending';
                  if (status === 'confirmed') {
                    badgeClass = 'badge-success';
                    badgeText = 'Confirmed';
                  } else if (status === 'rejected') {
                    badgeClass = 'badge-danger';
                    badgeText = 'Rejected';
                  } else if (status === 'cancelled') {
                    badgeClass = 'badge-neutral';
                    badgeText = 'Cancelled';
                  }

                  return (
                    <tr key={b.id || b._id}>
                      <td>
                        <div className="table-prop-title">
                          {b.propertyName || b.propertyId?.title || 'Property'}
                        </div>
                        <div className="table-prop-id">
                          {b.id} • {b.propertyLocation || b.propertyId?.location || 'India'}
                        </div>
                      </td>
                      <td>
                        <div className="table-cust-name">
                          {b.customerName || (b.customerId ? `Guest (${b.customerId})` : 'Guest')}
                        </div>
                        <div className="table-cust-email">
                          {b.customerEmail || (b.customerId ? `ID: ${b.customerId}` : '')}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, fontSize: '0.84rem' }}>{datesText}</td>
                      <td>
                        {b.guests || 1} Guests{' '}
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                          ({nights}N)
                        </span>
                      </td>
                      <td
                        style={{
                          fontWeight: 800,
                          color: 'var(--primary-dark)',
                          fontSize: '0.92rem'
                        }}
                      >
                        {formatINR(b.totalPrice || 0)}
                      </td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{badgeText}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to="/owner/bookings" className="btn btn-outline btn-sm">
                          {status === 'pending' ? 'Review' : 'View'}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Property Performance Section */}
      <div className="section-header-row">
        <div>
          <h2 className="section-title">Property Performance</h2>
          <p className="section-subtitle">
            Real-time occupancy rates, confirmed bookings, and live market demand scores.
          </p>
        </div>
        <Link to="/owner/properties" className="btn btn-outline btn-sm">
          <span>View All Properties</span>
        </Link>
      </div>

      <div className="performance-grid" id="dashboard-performance-grid">
        {loading ? (
          <div
            style={{
              gridColumn: '1 / -1',
              textAlign: 'center',
              padding: '24px',
              color: 'var(--text-muted)'
            }}
          >
            Loading properties from server...
          </div>
        ) : error ? (
          <div
            className="empty-state"
            style={{ gridColumn: '1 / -1', padding: '36px 20px', textAlign: 'center' }}
          >
            <h3 style={{ color: '#991b1b', marginBottom: '12px' }}>
              Unable to connect to the server. Please try again.
            </h3>
            <button type="button" className="btn btn-primary btn-sm" onClick={loadDashboard}>
              Retry
            </button>
          </div>
        ) : ownerProperties.length === 0 ? (
          <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
            <h3>No properties found.</h3>
            <p>You currently have no active listings registered in your portfolio.</p>
          </div>
        ) : (
          ownerProperties.map((prop) => {
            const propId = prop._id || prop.id;
            const occStats = OccupancyEngine.calculatePropertyOccupancy(
              propId,
              undefined,
              undefined,
              ownerBookings
            );
            const demandStats = DemandEngine.calculateDemandScore(propId, ownerBookings);
            const pricingRec = PricingEngine.calculateDynamicPrice(prop, undefined, ownerBookings);
            const currentRate = prop.currentPrice || prop.pricePerNight || 0;
            const recRate = pricingRec?.recommendedPrice || currentRate;
            const locationStr = prop.area ? `${prop.area}, ${prop.location}` : prop.location;

            return (
              <div className="performance-card" key={propId}>
                <div className="performance-media">
                  <img
                    src={prop.image || PROPERTY_IMAGE_FALLBACK}
                    alt={prop.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                    }}
                  />
                  <span className="badge badge-primary performance-badge-left">
                    {prop.type || 'Stay'}
                  </span>
                  <div className="performance-badge-right">
                    <span className={`demand-badge ${demandStats.badgeClass}`}>
                      {demandStats.icon} {demandStats.level} • {demandStats.score}/100
                    </span>
                  </div>
                </div>

                <div className="performance-body">
                  <div>
                    <h3 className="performance-title">{prop.name}</h3>
                    <div className="performance-location">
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
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{locationStr}, India</span>
                    </div>
                  </div>

                  <div className="performance-stats-strip">
                    <div className="perf-stat-item">
                      <span className="perf-stat-label">Occupancy</span>
                      <strong className="perf-stat-val" style={{ color: 'var(--primary-dark)' }}>
                        {occStats.occupancyRate}%
                      </strong>
                    </div>
                    <div className="perf-stat-item">
                      <span className="perf-stat-label">Confirmed</span>
                      <strong className="perf-stat-val">{occStats.confirmedBookingsCount}</strong>
                    </div>
                    <div className="perf-stat-item">
                      <span className="perf-stat-label">Demand Score</span>
                      <strong className="perf-stat-val">{demandStats.score}/100</strong>
                    </div>
                  </div>

                  <div className="performance-footer" style={{ alignItems: 'flex-end' }}>
                    <div>
                      <div className="performance-price">
                        {formatINR(currentRate)} <span>/ night</span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: 'var(--text-secondary)',
                          marginTop: '2px'
                        }}
                      >
                        Recommended:{' '}
                        <strong style={{ color: 'var(--primary-dark)' }}>
                          {formatINR(recRate)}
                        </strong>
                      </div>
                    </div>
                    <Link to={`/owner/pricing?id=${propId}`} className="btn btn-primary btn-sm">
                      Optimize Price
                    </Link>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </OwnerLayout>
  );
}

