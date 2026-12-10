import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import OwnerLayout from '../../layouts/OwnerLayout';
import {
  BookingOverviewChart,
  OccupancyChart,
  PriceTrendChart,
  RevenueByPropertyChart,
  RevenueTrendChart
} from '../../components/AnalyticsCharts';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';
import AnalyticsEngine from '../../utils/analyticsEngine';
import OccupancyEngine from '../../utils/occupancyEngine';
import { formatINR } from '../../utils/priceUtils';

export default function OwnerAnalyticsPage() {
  const { user } = useAuth();
  const ownerId = user?.id || user?._id || 'OWN001';

  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pricingHistory, setPricingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [selectedProperty, setSelectedProperty] = useState('all');
  const [selectedDateRange, setSelectedDateRange] = useState('30d');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      let propsRes = await ApiClient.getProperties({ ownerId });
      if (!Array.isArray(propsRes) || propsRes.length === 0) {
        const allProps = await ApiClient.getProperties({});
        propsRes = (allProps || []).filter(
          (p) => String(p.ownerId).trim() === String(ownerId).trim()
        );
      }

      const normalizedProps = (Array.isArray(propsRes) ? propsRes : []).map((p) => {
        const pId = String(p.id || p._id || '');
        return {
          ...p,
          id: pId,
          _id: pId,
          name: p.name || p.title || 'Untitled Property',
          title: p.name || p.title || 'Untitled Property',
          currentPrice: p.currentPrice || p.pricePerNight || 0,
          basePrice: p.basePrice || p.pricePerNight || p.currentPrice || 0
        };
      });

      let allBookings = [];
      try {
        const bRes = await ApiClient.getBookings();
        allBookings = Array.isArray(bRes) ? bRes : [];
      } catch {
        allBookings = [];
      }

      const ownerPropIds = new Set(normalizedProps.map((p) => p.id));
      const ownerBookings = allBookings
        .filter((b) => {
          if (!b) return false;
          const bPropId =
            b.propertyId && typeof b.propertyId === 'object'
              ? String(b.propertyId.id || b.propertyId._id || '')
              : String(b.propertyId || '');
          if (ownerPropIds.has(bPropId)) return true;
          if (b.propertyId && typeof b.propertyId === 'object' && b.propertyId.ownerId) {
            return String(b.propertyId.ownerId).trim() === String(ownerId).trim();
          }
          if (b.ownerId && String(b.ownerId).trim() === String(ownerId).trim()) return true;
          return false;
        })
        .map((b) => {
          const bPropId =
            b.propertyId && typeof b.propertyId === 'object'
              ? String(b.propertyId.id || b.propertyId._id || '')
              : String(b.propertyId || '');
          const checkInStr =
            typeof b.checkIn === 'string'
              ? b.checkIn.split('T')[0]
              : b.checkIn
                ? new Date(b.checkIn).toISOString().split('T')[0]
                : '';
          const checkOutStr =
            typeof b.checkOut === 'string'
              ? b.checkOut.split('T')[0]
              : b.checkOut
                ? new Date(b.checkOut).toISOString().split('T')[0]
                : '';

          return {
            ...b,
            propertyId: bPropId,
            checkIn: checkInStr,
            checkOut: checkOutStr
          };
        });

      const historyResults = await Promise.all(
        normalizedProps.map((p) => ApiClient.getPricingHistory(p.id, 50).catch(() => []))
      );

      setProperties(normalizedProps);
      setBookings(ownerBookings);
      setPricingHistory(historyResults.flat());
    } catch {
      setProperties([]);
      setBookings([]);
      setPricingHistory([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    document.title = 'Analytics & Insights | DynamicRent';
    loadAnalytics();
  }, [loadAnalytics]);

  const analyticsData = useMemo(() => {
    const activeProps =
      selectedProperty === 'all'
        ? properties
        : properties.filter((p) => (p.id || p._id) === selectedProperty);

    const scopedBookings =
      selectedProperty === 'all'
        ? bookings
        : bookings.filter((b) => b.propertyId === selectedProperty);

    const filteredBookings = AnalyticsEngine.filterBookingsByDateRange(
      scopedBookings,
      selectedDateRange
    );

    const totalRevenue = AnalyticsEngine.calculateRevenue(filteredBookings);
    const bookingStats = AnalyticsEngine.calculateBookingStats(filteredBookings);
    const avgBookingVal = AnalyticsEngine.calculateAverageBookingValue(
      totalRevenue,
      bookingStats.confirmed
    );

    const occupancyRate =
      selectedProperty === 'all'
        ? OccupancyEngine.calculateOverallOwnerOccupancy(activeProps, bookings).overallOccupancyRate
        : OccupancyEngine.calculatePropertyOccupancy(
            selectedProperty,
            undefined,
            undefined,
            bookings
          ).occupancyRate;

    const performanceList = AnalyticsEngine.calculatePropertyPerformance(properties, bookings);
    const { topEarner, lowOccupancy } =
      AnalyticsEngine.getTopAndLowPerformingProperties(performanceList);
    const priceStats = AnalyticsEngine.calculatePriceStats(properties, pricingHistory);

    const insights = error
      ? [{ id: 'offline', text: 'Server connection unavailable. Please ensure the backend is running.' }]
      : AnalyticsEngine.generateInsights({
          topEarner,
          lowOccupancy,
          averageBookingValue: avgBookingVal,
          bookingStats,
          priceStats
        });

    const revTimeline = AnalyticsEngine.buildRevenueTimeline(scopedBookings, selectedDateRange);
    const occList = properties.map((p) => ({
      name: p.name,
      occupancy: OccupancyEngine.calculatePropertyOccupancy(p.id, undefined, undefined, bookings)
        .occupancyRate
    }));
    const revList = properties.map((p) => {
      const pConf = bookings.filter(
        (b) => b.propertyId === p.id && (b.status || '').toLowerCase() === 'confirmed'
      );
      return {
        name: p.name,
        revenue: pConf.reduce((sum, b) => sum + (b.totalPrice || 0), 0)
      };
    });
    const priceTimeline = AnalyticsEngine.buildPriceTimeline(
      selectedProperty,
      properties,
      pricingHistory
    );

    return {
      totalRevenue,
      bookingStats,
      avgBookingVal,
      occupancyRate,
      performanceList,
      topEarner,
      lowOccupancy,
      priceStats,
      insights,
      revTimeline,
      occList,
      revList,
      priceTimeline
    };
  }, [properties, bookings, pricingHistory, selectedProperty, selectedDateRange, error]);

  return (
    <OwnerLayout
      title="Analytics & Insights"
      subtitle="Understand your property performance, revenue and pricing trends."
    >
      {error && (
        <div
          id="analytics-error-banner"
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
              id="analytics-error-text"
              style={{ color: '#991b1b', fontWeight: 500, fontSize: '0.92rem' }}
            >
              Unable to connect to the server. Please try again.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadAnalytics}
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

      {/* Controls & Filter Card */}
      <div className="filter-card" style={{ marginBottom: '24px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '280px' }}>
            <label
              className="form-label"
              htmlFor="analytics-property-select"
              style={{ marginBottom: 0, whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            >
              Select Listing:
            </label>
            <select
              id="analytics-property-select"
              className="form-control"
              style={{ width: 'auto', minWidth: '260px', flex: 1 }}
              value={selectedProperty}
              onChange={(e) => setSelectedProperty(e.target.value)}
            >
              <option value="all">All Properties (Portfolio Wide)</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.location})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label
              className="form-label"
              htmlFor="analytics-date-range"
              style={{ marginBottom: 0, whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            >
              Date Window:
            </label>
            <select
              id="analytics-date-range"
              className="form-control"
              style={{ width: 'auto', minWidth: '170px' }}
              value={selectedDateRange}
              onChange={(e) => setSelectedDateRange(e.target.value)}
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="thisYear">This Year (Jan 1 → Now)</option>
              <option value="allTime">All Time</option>
            </select>
          </div>

          <div>
            <span className="badge badge-success">✓ Real-time Stored Data Active</span>
          </div>
        </div>
      </div>

      {/* 4 Key Statistic Cards */}
      <div
        className="owner-kpi-grid"
        style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '24px' }}
      >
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
          <div className="kpi-value" style={{ color: 'var(--primary-dark)' }} id="stat-total-revenue">
            {loading || error ? '--' : formatINR(analyticsData.totalRevenue)}
          </div>
          <div className="kpi-subtext">Confirmed stays only</div>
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
            id="stat-confirmed-bookings"
          >
            {loading || error ? '--' : analyticsData.bookingStats.confirmed}
          </div>
          <div className="kpi-subtext">Active guest reservations</div>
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
          <div className="kpi-value" style={{ color: 'var(--info)' }} id="stat-occupancy-rate">
            {loading || error ? '--' : `${analyticsData.occupancyRate}%`}
          </div>
          <div className="kpi-subtext">Current month capacity</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Avg Booking Value</span>
            <div className="kpi-icon-wrap amber">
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
            </div>
          </div>
          <div className="kpi-value" style={{ color: '#b45309' }} id="stat-avg-booking-value">
            {loading || error ? '--' : formatINR(analyticsData.avgBookingVal)}
          </div>
          <div className="kpi-subtext">Revenue / confirmed stays</div>
        </div>
      </div>

      {/* 2 Spotlight Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '20px',
          marginBottom: '28px'
        }}
        className="spotlight-grid"
      >
        <div
          className="owner-kpi-card"
          style={{ background: 'var(--primary-subtle)', border: '1.5px solid var(--primary-border)' }}
          id="spotlight-top-property"
        >
          {analyticsData.topEarner && analyticsData.topEarner.revenue > 0 ? (
            <>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--primary-dark)',
                  marginBottom: '2px'
                }}
              >
                ★ Top Performing Listing
              </div>
              <div
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  marginBottom: '6px'
                }}
              >
                {analyticsData.topEarner.name}
              </div>
              <div style={{ display: 'flex', gap: '14px', fontSize: '0.82rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                <span>
                  Revenue:{' '}
                  <strong style={{ color: 'var(--primary-dark)' }}>
                    {formatINR(analyticsData.topEarner.revenue)}
                  </strong>
                </span>
                <span>
                  Occupancy:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {analyticsData.topEarner.occupancy}%
                  </strong>
                </span>
                <span>
                  Confirmed:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {analyticsData.topEarner.confirmedCount}
                  </strong>
                </span>
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)'
                }}
              >
                ★ Top Performing Listing
              </div>
              <div
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginTop: '4px'
                }}
              >
                Awaiting confirmed bookings
              </div>
            </>
          )}
        </div>

        <div
          className="owner-kpi-card"
          style={{ background: '#fffbeb', border: '1.5px solid #fde68a' }}
          id="spotlight-low-property"
        >
          {analyticsData.lowOccupancy ? (
            <>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#b45309',
                  marginBottom: '2px'
                }}
              >
                ⚠ Property Needing Attention
              </div>
              <div
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  marginBottom: '6px'
                }}
              >
                {analyticsData.lowOccupancy.name}
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: '14px',
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '8px',
                  flexWrap: 'wrap'
                }}
              >
                <span>
                  Occupancy:{' '}
                  <strong style={{ color: '#b45309' }}>
                    {analyticsData.lowOccupancy.occupancy}%
                  </strong>
                </span>
                <span>
                  Demand:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {analyticsData.lowOccupancy.demandLevel}
                  </strong>
                </span>
                <span>
                  Rate:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {formatINR(analyticsData.lowOccupancy.currentPrice)}
                  </strong>
                </span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                💡 Suggestion: Consider reviewing price in{' '}
                <Link
                  to={`/owner/pricing?id=${analyticsData.lowOccupancy.id}`}
                  style={{
                    color: 'var(--primary-dark)',
                    fontWeight: 700,
                    textDecoration: 'underline'
                  }}
                >
                  Dynamic Pricing
                </Link>{' '}
                to stimulate demand.
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)'
                }}
              >
                ⚠ Property Needing Attention
              </div>
              <div
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginTop: '4px'
                }}
              >
                Portfolio metrics balanced
              </div>
            </>
          )}
        </div>
      </div>

      {/* Chart Grid 1: Revenue Trend & Booking Overview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.4fr 1fr',
          gap: '24px',
          marginBottom: '28px'
        }}
        className="analytics-chart-grid"
      >
        <div className="owner-table-card" style={{ padding: '22px', marginBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  margin: 0,
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Revenue Trend
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Confirmed rental revenue accumulated across the selected date window.
              </p>
            </div>
            <span className="badge badge-success">Line Chart</span>
          </div>
          <div style={{ position: 'relative', height: '260px', width: '100%' }}>
            <RevenueTrendChart timelineData={analyticsData.revTimeline} />
          </div>
        </div>

        <div className="owner-table-card" style={{ padding: '22px', marginBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  margin: 0,
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Booking Overview
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Confirmed vs Pending vs Rejected requests.
              </p>
            </div>
            <span className="badge badge-neutral">Doughnut</span>
          </div>
          <div style={{ position: 'relative', height: '260px', width: '100%' }}>
            <BookingOverviewChart statusCounts={analyticsData.bookingStats} />
          </div>
        </div>
      </div>

      {/* Chart Grid 2: Occupancy & Revenue by Property */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          marginBottom: '32px'
        }}
        className="analytics-chart-grid"
      >
        <div className="owner-table-card" style={{ padding: '22px', marginBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  margin: 0,
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Occupancy Overview (%)
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Calculated from confirmed calendar nights via Occupancy Engine.
              </p>
            </div>
            <span className="badge badge-primary">Bar Chart</span>
          </div>
          <div style={{ position: 'relative', height: '260px', width: '100%' }}>
            <OccupancyChart propertyOccupancies={analyticsData.occList} />
          </div>
        </div>

        <div className="owner-table-card" style={{ padding: '22px', marginBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  margin: 0,
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Revenue by Property
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Total confirmed earnings generated per listing.
              </p>
            </div>
            <span className="badge badge-success">Ranked Bar</span>
          </div>
          <div style={{ position: 'relative', height: '260px', width: '100%' }}>
            <RevenueByPropertyChart propertyRevenues={analyticsData.revList} />
          </div>
        </div>
      </div>

      {/* Property Performance Ranking Table */}
      <div className="owner-table-card" style={{ marginBottom: '32px' }}>
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '1.2rem',
                fontWeight: 800,
                margin: 0,
                fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
              }}
            >
              Property Performance Ranking
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
              Transparent performance rating based on occupancy, demand tier, and revenue volume.
            </p>
          </div>
          <Link to="/owner/pricing" className="btn btn-primary btn-sm">
            Optimize Pricing
          </Link>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Bookings</th>
                <th>Confirmed Revenue</th>
                <th>Occupancy</th>
                <th>Current Price</th>
                <th>Demand</th>
                <th>Performance Tier</th>
              </tr>
            </thead>
            <tbody id="performance-table-tbody">
              {analyticsData.performanceList.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}
                  >
                    No properties found.
                  </td>
                </tr>
              ) : (
                analyticsData.performanceList.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div
                        style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}
                      >
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {p.location} • {p.id}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {p.confirmedCount}{' '}
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                        ({p.bookingsCount} total)
                      </span>
                    </td>
                    <td style={{ fontWeight: 800, color: 'var(--primary-dark)' }}>
                      {formatINR(p.revenue)}
                    </td>
                    <td style={{ fontWeight: 700 }}>{p.occupancy}%</td>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {formatINR(p.currentPrice)}
                    </td>
                    <td>
                      <span className={`demand-badge ${p.demandBadgeClass}`}>
                        {p.demandLevel} • {p.demandScore}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${p.performanceBadgeClass}`}>
                        {p.performanceTier}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pricing Performance & Historical Price Trend */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.1fr 1fr',
          gap: '24px',
          marginBottom: '32px'
        }}
        className="analytics-chart-grid"
      >
        <div className="owner-table-card" style={{ marginBottom: 0 }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3
              style={{
                fontSize: '1.05rem',
                fontWeight: 800,
                margin: 0,
                fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
              }}
            >
              Pricing Performance Audit
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
              Base vs Current rates and price movement bounds.
            </p>
          </div>
          <div className="owner-table-wrapper">
            <table className="owner-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Base</th>
                  <th>Current</th>
                  <th>Updates</th>
                  <th>Highest</th>
                  <th>Lowest</th>
                </tr>
              </thead>
              <tbody id="pricing-performance-tbody">
                {analyticsData.priceStats.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        textAlign: 'center',
                        padding: '24px',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      No pricing history found.
                    </td>
                  </tr>
                ) : (
                  analyticsData.priceStats.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {p.id}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {formatINR(p.basePrice)}
                      </td>
                      <td style={{ fontWeight: 800, color: 'var(--primary-dark)' }}>
                        {formatINR(p.currentPrice)}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{p.changeCount} approved updates</span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {formatINR(p.highestPrice)}
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {formatINR(p.lowestPrice)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="owner-table-card" style={{ padding: '20px', marginBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '14px'
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  margin: 0,
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Price Movement Trend
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Chronological approved rate adjustments.
              </p>
            </div>
            <span className="badge badge-primary">Price Log</span>
          </div>
          <div style={{ position: 'relative', height: '230px', width: '100%' }}>
            <PriceTrendChart priceTimeline={analyticsData.priceTimeline} />
          </div>
        </div>
      </div>

      {/* Automated Pricing Insights */}
      <div className="owner-table-card" style={{ padding: '22px 24px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
          <span style={{ fontSize: '1.25rem' }}>📊</span>
          <h3
            style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              margin: 0,
              fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
            }}
          >
            Automated Portfolio Insights
          </h3>
        </div>
        <div
          id="analytics-insights-list"
          style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
        >
          {analyticsData.insights.map((ins) => (
            <div
              key={ins.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '10px 0',
                borderBottom: '1px solid var(--border-light)',
                fontSize: '0.88rem',
                lineHeight: 1.45
              }}
            >
              <span
                style={{
                  color: 'var(--primary)',
                  fontSize: '1.1rem',
                  flexShrink: 0,
                  lineHeight: 1
                }}
              >
                💡
              </span>
              <div>
                {ins.boldPrefix && <strong>{ins.boldPrefix} </strong>}
                {ins.prefix}
                {ins.boldMid && <strong>{ins.boldMid}</strong>}
                {ins.text}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Educational Infographic Strip */}
      <div
        className="owner-table-card"
        style={{
          background: 'var(--surface)',
          border: '1.5px solid var(--primary-border)',
          padding: '22px 26px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div>
            <h3
              style={{
                fontSize: '1.15rem',
                fontWeight: 800,
                color: 'var(--primary-dark)',
                margin: 0,
                fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
              }}
            >
              How DynamicRent Optimizes Your Pricing Pipeline
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
              End-to-end data pipeline from customer bookings to revenue maximization.
            </p>
          </div>
          <span className="badge badge-success">6-Stage Optimization Loop</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: '12px',
            textAlign: 'center'
          }}
          className="viva-pipeline-grid"
        >
          {[
            { num: 1, title: 'Booking Activity', desc: 'Guest reservation requests' },
            { num: 2, title: 'Occupancy Calculation', desc: 'Confirmed stay nights ratio' },
            { num: 3, title: 'Demand Analysis', desc: '0–100 composite index' },
            { num: 4, title: 'Recommended Price', desc: 'Rule multipliers & limits' },
            { num: 5, title: 'Owner Approval', desc: 'Manual oversight & audit' },
            { num: 6, title: 'Revenue Tracking', desc: 'Live analytics & insights' }
          ].map((step) => (
            <div
              key={step.num}
              style={{
                background: 'var(--primary-subtle)',
                border: '1px solid var(--primary-border)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 8px'
              }}
            >
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary-dark)' }}>
                {step.num}
              </div>
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginTop: '4px'
                }}
              >
                {step.title}
              </div>
              <div
                style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}
              >
                {step.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </OwnerLayout>
  );
}

