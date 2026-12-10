import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import OwnerLayout from '../../layouts/OwnerLayout';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import { formatINR } from '../../utils/priceUtils';

export default function OwnerPriceHistoryPage() {
  const { user } = useAuth();
  const ownerId = user?.id || user?._id || 'OWN001';

  const [ownerProperties, setOwnerProperties] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [directionFilter, setDirectionFilter] = useState('all');

  const fetchHistory = useCallback(
    async (targetPropId = propertyFilter) => {
      setLoading(true);
      setError(null);
      try {
        const propsRes = await ApiClient.getProperties({ ownerId });
        const ownerProps = (Array.isArray(propsRes) ? propsRes : []).filter(
          (p) => String(p.ownerId).trim() === String(ownerId).trim()
        );
        setOwnerProperties(ownerProps);

        let rawRecords = [];
        if (targetPropId !== 'all') {
          const hist = await ApiClient.getPricingHistory(targetPropId, 100);
          const propObj = ownerProps.find((p) => String(p._id || p.id) === targetPropId);
          rawRecords = hist.map((r) => ({
            ...r,
            propertyName: propObj?.title || propObj?.name || 'Property',
            propertyId: targetPropId
          }));
        } else {
          const results = await Promise.all(
            ownerProps.map(async (p) => {
              try {
                const pId = String(p._id || p.id);
                const hist = await ApiClient.getPricingHistory(pId, 50);
                return hist.map((r) => ({
                  ...r,
                  propertyName: p.title || p.name || 'Property',
                  propertyId: pId
                }));
              } catch {
                return [];
              }
            })
          );
          rawRecords = results.flat();
        }

        rawRecords.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        setRecords(rawRecords);
      } catch (err) {
        setRecords([]);
        setError(err.message || 'Unable to connect to the server. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [ownerId, propertyFilter]
  );

  useEffect(() => {
    document.title = 'Price History Log | DynamicRent';
    fetchHistory(propertyFilter);
  }, [fetchHistory, propertyFilter]);

  const kpis = useMemo(() => {
    const totalCount = records.length;
    const increases = records.filter((r) => (r.calculatedPrice || 0) > (r.basePrice || 0)).length;
    const decreases = records.filter((r) => (r.calculatedPrice || 0) < (r.basePrice || 0)).length;
    const avgShift =
      totalCount > 0
        ? Math.round(
            records.reduce(
              (sum, r) => sum + ((r.calculatedPrice || 0) - (r.basePrice || 0)),
              0
            ) / totalCount
          )
        : 0;
    return { totalCount, increases, decreases, avgShift };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const diff = (r.calculatedPrice || 0) - (r.basePrice || 0);
      if (directionFilter === 'increase' && diff <= 0) return false;
      if (directionFilter === 'decrease' && diff >= 0) return false;

      if (q) {
        const matchProp = (r.propertyName || '').toLowerCase().includes(q);
        const matchId = String(r._id || '').toLowerCase().includes(q);
        const matchPropId = String(r.propertyId || '').toLowerCase().includes(q);
        if (!matchProp && !matchId && !matchPropId) return false;
      }
      return true;
    });
  }, [records, searchQuery, directionFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setDirectionFilter('all');
    if (propertyFilter !== 'all') {
      setPropertyFilter('all');
    } else {
      fetchHistory('all');
    }
  };

  return (
    <OwnerLayout
      title="Price History Log"
      subtitle="Chronological record of approved dynamic rate adjustments and algorithmic multiplier triggers."
    >
      {/* Summary KPI Cards */}
      <div
        className="owner-kpi-grid"
        style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '24px' }}
      >
        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Price Changes</span>
            <div className="kpi-icon-wrap blue">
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
          <div className="kpi-value" id="hist-stat-total">
            {loading || error ? '--' : kpis.totalCount}
          </div>
          <div className="kpi-subtext">Approved &amp; logged adjustments</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Average Shift</span>
            <div className="kpi-icon-wrap">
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
          <div className="kpi-value" style={{ color: 'var(--primary-dark)' }} id="hist-stat-avg">
            {loading || error
              ? '--'
              : `${kpis.avgShift >= 0 ? '+' : '-'}₹${Math.abs(kpis.avgShift).toLocaleString(
                  'en-IN'
                )}`}
          </div>
          <div className="kpi-subtext">Net pricing movement</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Rate Increases</span>
            <div className="kpi-icon-wrap">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--primary-dark)' }} id="hist-stat-inc">
            {loading || error ? '--' : kpis.increases}
          </div>
          <div className="kpi-subtext">High demand captures</div>
        </div>

        <div className="owner-kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Rate Decreases</span>
            <div className="kpi-icon-wrap amber">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
          <div className="kpi-value" style={{ color: '#b45309' }} id="hist-stat-dec">
            {loading || error ? '--' : kpis.decreases}
          </div>
          <div className="kpi-subtext">Off-peak volume stimulants</div>
        </div>
      </div>

      {/* Filter Card */}
      <div className="filter-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            flexWrap: 'wrap'
          }}
        >
          <div className="search-input-wrapper" style={{ flex: 1, minWidth: '240px' }}>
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
              id="history-search-input"
              className="form-control"
              placeholder="Search listing, reason, or audit ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label
              className="form-label"
              htmlFor="history-property-filter"
              style={{ marginBottom: 0, fontSize: '0.78rem' }}
            >
              Listing:
            </label>
            <select
              id="history-property-filter"
              className="form-control"
              style={{ width: 'auto', minWidth: '180px' }}
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
            >
              <option value="all">All Properties</option>
              {ownerProperties.map((p) => {
                const pId = String(p._id || p.id);
                return (
                  <option key={pId} value={pId}>
                    {p.title || p.name || 'Untitled Property'}
                  </option>
                );
              })}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label
              className="form-label"
              htmlFor="history-direction-filter"
              style={{ marginBottom: 0, fontSize: '0.78rem' }}
            >
              Change:
            </label>
            <select
              id="history-direction-filter"
              className="form-control"
              style={{ width: 'auto', minWidth: '140px' }}
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
            >
              <option value="all">All Changes</option>
              <option value="increase">Increases Only</option>
              <option value="decrease">Decreases Only</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            id="history-reset-btn"
            onClick={resetFilters}
          >
            Reset Filters
          </button>
        </div>

        <div className="filter-actions" style={{ marginTop: '12px', paddingTop: '12px' }}>
          <span className="filter-results-count" id="history-results-count">
            Showing {filteredRecords.length} of {records.length} audit records
          </span>
          <Link to="/owner/pricing" className="btn btn-primary btn-sm">
            Optimize Rates
          </Link>
        </div>
      </div>

      {loading && (
        <div id="history-loading-state" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '14px' }}>
            Loading pricing history records from server...
          </p>
        </div>
      )}

      {!loading && error && (
        <div id="history-api-error-state" className="empty-state">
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
          <h3 style={{ color: '#991b1b' }}>Unable to Connect to Server</h3>
          <p
            id="history-api-error-message"
            style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}
          >
            {error}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => fetchHistory(propertyFilter)}
          >
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="owner-table-card" id="history-table-card">
          <div className="owner-table-wrapper">
            <table className="owner-table">
              <thead>
                <tr>
                  <th>Calculation Date / ID</th>
                  <th>Listing</th>
                  <th>Base Price</th>
                  <th>Suggested Price</th>
                  <th>Adjustment</th>
                  <th>Algorithmic Factors</th>
                </tr>
              </thead>
              <tbody id="price-history-tbody">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        textAlign: 'center',
                        padding: '40px 20px',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      <div style={{ fontSize: '1.6rem', marginBottom: '8px' }}>📋</div>
                      <div
                        style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}
                      >
                        No price calculation records found.
                      </div>
                      <div
                        style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}
                      >
                        Quotes calculated on the Dynamic Pricing page will appear here as an audit
                        trail.
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r) => {
                    const formattedDate = r.createdAt ? DateUtils.formatDate(r.createdAt) : '--';
                    const recordId = String(r._id || '');
                    const shortId =
                      recordId.length > 8 ? recordId.slice(-6).toUpperCase() : recordId;
                    const basePrice = r.basePrice || 0;
                    const calcPrice = r.calculatedPrice || 0;
                    const priceDiff = calcPrice - basePrice;
                    const isPositive = priceDiff >= 0;
                    const badgeClass =
                      priceDiff > 0
                        ? 'badge-success'
                        : priceDiff < 0
                          ? 'badge-warning'
                          : 'badge-neutral';
                    const changeSign = isPositive ? '+' : '';
                    const pct =
                      basePrice > 0 ? Math.round((priceDiff / basePrice) * 1000) / 10 : 0;
                    const changeText = `${changeSign}₹${Math.abs(priceDiff).toLocaleString(
                      'en-IN'
                    )} (${changeSign}${pct}%)`;

                    const mult = r.multipliers || {};
                    const clamped =
                      mult.clampedMultiplier !== undefined ? mult.clampedMultiplier : 1.0;
                    const occRate = r.occupancyRate !== undefined ? r.occupancyRate : 0;
                    const demand = r.demandScore !== undefined ? r.demandScore : 0;
                    const duration = r.durationDays || 1;
                    const leadTime = r.leadTimeDays || 0;

                    return (
                      <tr key={recordId || `${r.propertyId}-${r.createdAt}`}>
                        <td
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--text-secondary)',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <strong>{formattedDate}</strong>
                          <div
                            style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}
                            title={`Quote ID: ${recordId}`}
                          >
                            #{shortId}
                          </div>
                        </td>
                        <td>
                          <div
                            style={{
                              fontWeight: 700,
                              color: 'var(--text-primary)',
                              fontSize: '0.92rem'
                            }}
                          >
                            {r.propertyName || 'Property'}
                          </div>
                          <div
                            style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                            title={`Property ID: ${r.propertyId}`}
                          >
                            ID: {String(r.propertyId).slice(-6).toUpperCase()}
                          </div>
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                          {formatINR(basePrice)}
                        </td>
                        <td
                          style={{
                            fontWeight: 800,
                            color: 'var(--primary-dark)',
                            fontSize: '0.95rem'
                          }}
                        >
                          {formatINR(calcPrice)}
                        </td>
                        <td>
                          <span className={`badge ${badgeClass}`}>{changeText}</span>
                        </td>
                        <td
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.45
                          }}
                        >
                          <div>
                            <strong>Stay Window:</strong> {duration}N duration, {leadTime}d advance
                            lead time
                          </div>
                          <div
                            style={{
                              color: 'var(--text-muted)',
                              fontSize: '0.78rem',
                              marginTop: '2px'
                            }}
                          >
                            Occupancy: {occRate}% • Demand: {demand}/100 • Net Multiplier:{' '}
                            <strong>{clamped}x</strong>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}

