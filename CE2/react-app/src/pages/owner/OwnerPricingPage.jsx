import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import OwnerLayout from '../../layouts/OwnerLayout';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import { formatINR } from '../../utils/priceUtils';

export default function OwnerPricingPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const requestedPropId = searchParams.get('id') || '';
  const ownerId = user?.id || user?._id || 'OWN001';

  const tomorrowStr = useMemo(() => DateUtils.getOffsetDateString(1), []);
  const defaultCheckoutStr = useMemo(() => DateUtils.getOffsetDateString(4), []);

  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [checkIn, setCheckIn] = useState(tomorrowStr);
  const [checkOut, setCheckOut] = useState(defaultCheckoutStr);

  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [error, setError] = useState(null);
  const [approving, setApproving] = useState(false);

  const selectedProperty = useMemo(
    () => properties.find((p) => String(p._id || p.id) === selectedPropertyId) || null,
    [properties, selectedPropertyId]
  );

  const fetchQuote = useCallback(
    async (propId, inDate, outDate) => {
      if (!propId || !inDate || !outDate) return;
      if (new Date(outDate) <= new Date(inDate)) {
        toast.warning('Check-out date must be strictly after check-in date.');
        return;
      }

      setQuoteLoading(true);
      setError(null);
      try {
        const res = await ApiClient.getPricingQuote(propId, inDate, outDate);
        setQuote(res);
      } catch (err) {
        const msg = err.message || 'Could not calculate dynamic pricing quote from backend.';
        setError(msg);
        toast.error(msg);
      } finally {
        setQuoteLoading(false);
      }
    },
    [toast]
  );

  const initPricingPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const propsRes = await ApiClient.getProperties({ ownerId });
      const ownerProps = (Array.isArray(propsRes) ? propsRes : []).filter(
        (p) => String(p.ownerId).trim() === String(ownerId).trim()
      );
      setProperties(ownerProps);

      if (ownerProps.length > 0) {
        const match = requestedPropId
          ? ownerProps.find(
              (p) => String(p._id || p.id).toLowerCase() === requestedPropId.toLowerCase()
            )
          : null;
        const initialId = String((match || ownerProps[0])._id || (match || ownerProps[0]).id);
        setSelectedPropertyId(initialId);
        await fetchQuote(initialId, checkIn, checkOut);
      } else {
        setSelectedPropertyId('');
        setQuote(null);
      }
    } catch {
      setError('Unable to connect to the server. Please try again.');
      toast.error('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [ownerId, requestedPropId, checkIn, checkOut, fetchQuote, toast]);

  useEffect(() => {
    document.title = 'Dynamic Pricing | DynamicRent';
    initPricingPage();
    // Only run on mount or owner/query change; date & property changes trigger fetchQuote directly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId, requestedPropId]);

  const handlePropertyChange = (newId) => {
    setSelectedPropertyId(newId);
    fetchQuote(newId, checkIn, checkOut);
  };

  const handleCheckInChange = (newIn) => {
    setCheckIn(newIn);
    let nextOut = checkOut;
    if (newIn) {
      const inDate = new Date(newIn);
      const outDate = new Date(checkOut);
      if (Number.isNaN(outDate.getTime()) || outDate <= inDate) {
        const adjusted = new Date(inDate.getFullYear(), inDate.getMonth(), inDate.getDate() + 3);
        const y = adjusted.getFullYear();
        const m = String(adjusted.getMonth() + 1).padStart(2, '0');
        const d = String(adjusted.getDate()).padStart(2, '0');
        nextOut = `${y}-${m}-${d}`;
        setCheckOut(nextOut);
      }
    }
    fetchQuote(selectedPropertyId, newIn, nextOut);
  };

  const handleCheckOutChange = (newOut) => {
    setCheckOut(newOut);
    fetchQuote(selectedPropertyId, checkIn, newOut);
  };

  const handleApprovePrice = async () => {
    if (!selectedPropertyId || !quote) {
      toast.warning('No pricing recommendation available to approve.');
      return;
    }

    const rawPrice = quote.suggestedPricePerNight || quote.calculatedPrice;
    const newPrice = Number(rawPrice);
    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      toast.warning('Invalid suggested price. Please recalculate dynamic pricing.');
      return;
    }

    const currentApproved = Number(
      selectedProperty?.currentPrice ??
        selectedProperty?.pricePerNight ??
        quote.currentPrice ??
        quote.basePrice
    );

    if (currentApproved === newPrice) {
      toast.warning('Current approved price already matches the recommended price.');
      return;
    }

    setApproving(true);
    try {
      await ApiClient.approvePrice(selectedPropertyId, newPrice, quote.quoteId || null);
      const verifiedProperty = await ApiClient.getPropertyById(selectedPropertyId);
      if (!verifiedProperty) {
        throw new Error('Could not retrieve updated property from server for verification.');
      }

      const savedCurrentPrice = verifiedProperty.currentPrice ?? verifiedProperty.pricePerNight;
      if (savedCurrentPrice !== newPrice) {
        throw new Error(
          `Server verification mismatch: saved current price is ₹${savedCurrentPrice}, expected ₹${newPrice}.`
        );
      }

      setProperties((prev) =>
        prev.map((p) =>
          String(p._id || p.id) === selectedPropertyId ? verifiedProperty : p
        )
      );

      const propTitle = verifiedProperty.title || verifiedProperty.name || 'Property';
      const preservedBase = verifiedProperty.basePrice ?? quote.basePrice;
      toast.success(
        `Approved rate of ${formatINR(newPrice)} / night for "${propTitle}" saved to MongoDB! (Base rate preserved: ${formatINR(preservedBase)})`
      );

      await fetchQuote(selectedPropertyId, checkIn, checkOut);
    } catch (err) {
      toast.error(err.message || 'Failed to approve price on the server.');
    } finally {
      setApproving(false);
    }
  };

  const handleDeclinePrice = () => {
    if (!selectedProperty) return;
    const currentRate = selectedProperty.pricePerNight || selectedProperty.currentPrice || 0;
    const propTitle = selectedProperty.title || selectedProperty.name || 'Property';
    toast.info(
      `Recommendation dismissed. Current rate of ${formatINR(
        currentRate
      )} / night maintained for "${propTitle}".`
    );
  };

  // Computed display metrics from quote + selectedProperty
  const basePrice =
    typeof quote?.basePrice === 'number'
      ? quote.basePrice
      : typeof selectedProperty?.basePrice === 'number'
        ? selectedProperty.basePrice
        : selectedProperty?.pricePerNight || 0;
  const currentPrice =
    typeof quote?.currentPrice === 'number'
      ? quote.currentPrice
      : typeof selectedProperty?.currentPrice === 'number'
        ? selectedProperty.currentPrice
        : selectedProperty?.pricePerNight || basePrice;
  const suggestedPrice = quote?.suggestedPricePerNight || quote?.calculatedPrice || basePrice;
  const duration = quote?.durationDays || 1;
  const leadTime = quote?.leadTimeDays || 0;
  const occupancy = quote?.occupancyRate || 0;
  const demand = quote?.demandScore || 0;
  const bookingCount = quote?.bookingCount || 0;
  const multipliers = quote?.multipliers || {};

  const minBound = Math.round(basePrice * (multipliers.minAllowedMultiplier || 0.7));
  const maxBound = Math.round(basePrice * (multipliers.maxAllowedMultiplier || 1.6));

  const occPct = Math.round((multipliers.occupancyAdjustment || 0) * 100);
  const leadPct = Math.round((multipliers.leadTimeAdjustment || 0) * 100);
  const durPct = Math.round((multipliers.durationAdjustment || 0) * 100);
  const clampedMult = multipliers.clampedMultiplier || 1.0;

  const priceDiff = suggestedPrice - currentPrice;
  const isPositive = priceDiff >= 0;
  const pct = currentPrice > 0 ? Math.round((priceDiff / currentPrice) * 1000) / 10 : 0;
  const demandTier = demand >= 70 ? 'High' : demand >= 40 ? 'Moderate' : 'Low';
  const totalEstimated = quote?.totalEstimatedPrice || suggestedPrice * duration;

  const breakdownRows = [
    {
      factor: 'Base Reference Rate',
      formula: 'Property original base price (anchor)',
      impact: formatINR(basePrice),
      isBold: true
    },
    {
      factor: 'Occupancy Surge/Discount',
      formula: `Local occupancy calculated at ${occupancy}%`,
      impact: `${occPct >= 0 ? '+' : ''}${occPct}%`
    },
    {
      factor: 'Advance Lead Time Adjustment',
      formula: `${leadTime} days advance reservation window`,
      impact: `${leadPct >= 0 ? '+' : ''}${leadPct}%`
    },
    {
      factor: 'Length-of-Stay Adjustment',
      formula: `${duration} nights stay duration`,
      impact: `${durPct >= 0 ? '+' : ''}${durPct}%`
    },
    {
      factor: 'Clamped Compound Multiplier',
      formula: `Bounded within safety limits [${multipliers.minAllowedMultiplier || 0.7}x, ${
        multipliers.maxAllowedMultiplier || 1.6
      }x]`,
      impact: `${clampedMult}x`
    },
    {
      factor: 'Suggested Nightly Price',
      formula: 'Base Rate × Multiplier (rounded to ₹50)',
      impact: `${formatINR(suggestedPrice)} / night`,
      isTotal: true
    },
    {
      factor: 'Total Estimated Stay Value',
      formula: `Suggested Nightly Rate × ${duration} nights`,
      impact: formatINR(totalEstimated),
      isBold: true
    }
  ];

  const isLoadingAny = loading || quoteLoading;

  return (
    <OwnerLayout
      title="Dynamic Pricing"
      subtitle="Optimize your property prices using demand and market conditions."
    >
      {/* Controls & Property / Date Selector Bar */}
      <div className="filter-card" style={{ marginBottom: '24px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            flexWrap: 'wrap'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              flex: 1,
              minWidth: '280px'
            }}
          >
            <label
              className="form-label"
              htmlFor="pricing-property-select"
              style={{ marginBottom: 0, whiteSpace: 'nowrap' }}
            >
              Select Property:
            </label>
            <select
              id="pricing-property-select"
              className="form-control"
              style={{ width: 'auto', minWidth: '280px', flex: 1 }}
              value={selectedPropertyId}
              onChange={(e) => handlePropertyChange(e.target.value)}
            >
              {properties.length === 0 ? (
                <option value="">No properties available</option>
              ) : (
                properties.map((p) => {
                  const pId = String(p._id || p.id);
                  const title = p.title || p.name || 'Untitled Property';
                  const loc = p.location ? ` (${p.location})` : '';
                  return (
                    <option key={pId} value={pId}>
                      {title}
                      {loc}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <label
              className="form-label"
              htmlFor="pricing-checkin-input"
              style={{ marginBottom: 0, whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            >
              Check-In:
            </label>
            <input
              type="date"
              id="pricing-checkin-input"
              className="form-control"
              style={{ width: 'auto', minWidth: '140px' }}
              min={tomorrowStr}
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <label
              className="form-label"
              htmlFor="pricing-checkout-input"
              style={{ marginBottom: 0, whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            >
              Check-Out:
            </label>
            <input
              type="date"
              id="pricing-checkout-input"
              className="form-control"
              style={{ width: 'auto', minWidth: '140px' }}
              min={checkIn || tomorrowStr}
              value={checkOut}
              onChange={(e) => handleCheckOutChange(e.target.value)}
            />
          </div>

          <div>
            <span className="badge badge-primary">⚡ Dynamic Pricing Engine Active</span>
          </div>
        </div>
      </div>

      {isLoadingAny && (
        <div id="pricing-loading-state" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '14px' }}>
            Calculating algorithmic price recommendation...
          </p>
        </div>
      )}

      {!isLoadingAny && error && (
        <div id="pricing-api-error-state" className="empty-state">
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
            id="pricing-api-error-message"
            style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}
          >
            {error}
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={initPricingPage}>
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && properties.length === 0 && (
        <div className="empty-state">
          <h3>No properties available</h3>
          <p>Create a property listing first to run dynamic pricing recommendations.</p>
          <Link to="/owner/properties" className="btn btn-primary btn-sm">
            Go to Properties
          </Link>
        </div>
      )}

      {!error && quote && selectedProperty && (
        <div
          id="pricing-cockpit-layout"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.2fr 1fr',
            gap: '24px',
            marginBottom: '32px'
          }}
          className="pricing-cockpit-grid"
        >
          {/* LEFT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="owner-kpi-card" style={{ padding: '20px' }}>
              <div className="kpi-header">
                <span className="kpi-label">Current Property Rate</span>
                <span className="badge badge-neutral">Active Customer Price</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div>
                  <div
                    className="kpi-value"
                    style={{ color: 'var(--primary-dark)' }}
                    id="current-price-val"
                  >
                    {formatINR(currentPrice)}
                  </div>
                  <div className="kpi-subtext">
                    Base Anchor:{' '}
                    <strong id="base-price-val" style={{ color: 'var(--text-primary)' }}>
                      {formatINR(basePrice)}
                    </strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--text-secondary)',
                      textTransform: 'uppercase',
                      fontWeight: 700
                    }}
                  >
                    Safe Price Limit
                  </div>
                  <div
                    style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)' }}
                    id="price-range-val"
                  >
                    {formatINR(minBound)} – {formatINR(maxBound)}
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px',
                boxShadow: 'var(--shadow-xs)'
              }}
            >
              <h3
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  margin: '0 0 4px 0',
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
              >
                Live Market Signals &amp; Multipliers
              </h3>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  margin: '0 0 16px 0'
                }}
              >
                Calculated in real-time from occupancy, market demand, advance lead time, and stay
                duration.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                <div
                  style={{
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '4px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Occupancy
                    </span>
                    <span
                      className={`badge ${
                        occPct > 0
                          ? 'badge-success'
                          : occPct < 0
                            ? 'badge-warning'
                            : 'badge-neutral'
                      }`}
                      id="factor-occupancy-badge"
                    >
                      {occPct >= 0 ? '+' : ''}
                      {occPct}%
                    </span>
                  </div>
                  <div
                    style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}
                    id="factor-occupancy-val"
                  >
                    {occupancy}%
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '4px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Demand Tier
                    </span>
                    <span
                      className={`badge ${bookingCount > 0 ? 'badge-primary' : 'badge-neutral'}`}
                      id="factor-demand-badge"
                    >
                      {bookingCount === 1 ? '1 Confirmed' : `${bookingCount} Confirmed`}
                    </span>
                  </div>
                  <div
                    style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}
                    id="factor-demand-val"
                  >
                    {demandTier} ({demand}/100)
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '4px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Lead Time
                    </span>
                    <span
                      className={`badge ${
                        leadPct > 0
                          ? 'badge-success'
                          : leadPct < 0
                            ? 'badge-warning'
                            : 'badge-neutral'
                      }`}
                      id="factor-season-badge"
                    >
                      {leadPct >= 0 ? '+' : ''}
                      {leadPct}%
                    </span>
                  </div>
                  <div
                    style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}
                    id="factor-season-val"
                  >
                    {leadTime} Days Advance
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '4px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Stay Duration
                    </span>
                    <span
                      className={`badge ${
                        durPct > 0
                          ? 'badge-success'
                          : durPct < 0
                            ? 'badge-warning'
                            : 'badge-neutral'
                      }`}
                      id="factor-day-badge"
                    >
                      {durPct >= 0 ? '+' : ''}
                      {durPct}%
                    </span>
                  </div>
                  <div
                    style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}
                    id="factor-day-val"
                  >
                    {duration} Nights Stay
                  </div>
                </div>

                <div
                  style={{
                    gridColumn: '1 / -1',
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Clamped Compound Multiplier
                    </div>
                    <div
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        marginTop: '2px'
                      }}
                    >
                      Safety bounds [{multipliers.minAllowedMultiplier || 0.7}x –{' '}
                      {multipliers.maxAllowedMultiplier || 1.6}x]
                    </div>
                  </div>
                  <span className="badge badge-primary" id="factor-amenity-badge">
                    {clampedMult}x Multiplier
                  </span>
                </div>
              </div>
            </div>

            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-xs)'
              }}
            >
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                <h3
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    margin: 0,
                    fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                  }}
                >
                  Step-by-Step Price Breakdown
                </h3>
              </div>
              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th>Pricing Layer</th>
                      <th>Basis / Rule</th>
                      <th style={{ textAlign: 'right' }}>Impact</th>
                    </tr>
                  </thead>
                  <tbody id="pricing-breakdown-tbody">
                    {breakdownRows.map((r) => (
                      <tr
                        key={r.factor}
                        style={
                          r.isTotal
                            ? { background: 'var(--primary-light)', fontWeight: 800 }
                            : undefined
                        }
                      >
                        <td style={{ padding: '10px 14px', fontWeight: 700 }}>{r.factor}</td>
                        <td
                          style={{
                            padding: '10px 14px',
                            color: 'var(--text-secondary)',
                            fontSize: '0.82rem'
                          }}
                        >
                          {r.formula}
                        </td>
                        <td
                          style={{
                            padding: '10px 14px',
                            textAlign: 'right',
                            ...(r.isTotal
                              ? { fontSize: '1.05rem', color: 'var(--primary-dark)', fontWeight: 800 }
                              : r.isBold
                                ? { fontWeight: 700, color: 'var(--text-primary)' }
                                : { fontWeight: 600, color: 'var(--text-primary)' })
                          }}
                        >
                          {r.impact}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                background: 'var(--surface)',
                border: '1.5px solid var(--primary-border)',
                borderRadius: 'var(--radius-xl)',
                padding: '28px',
                boxShadow: 'var(--shadow-md)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '440px'
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '20px'
                  }}
                >
                  <span
                    className="badge badge-primary"
                    style={{ fontSize: '0.82rem', padding: '5px 12px' }}
                  >
                    Algorithm Recommendation
                  </span>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      textTransform: 'uppercase'
                    }}
                  >
                    Step 8 Engine
                  </span>
                </div>

                <div
                  style={{
                    textAlign: 'center',
                    padding: '24px',
                    background: 'var(--primary-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--primary-border)',
                    marginBottom: '20px'
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-secondary)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      fontWeight: 700
                    }}
                  >
                    Recommended Optimal Rate
                  </div>
                  <div
                    style={{
                      fontSize: '2.8rem',
                      fontWeight: 800,
                      fontFamily: "var(--font-heading, 'Outfit', sans-serif)",
                      color: 'var(--primary-dark)',
                      margin: '4px 0 2px'
                    }}
                    id="recommended-price-display"
                  >
                    {formatINR(suggestedPrice)}
                  </div>
                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                      marginBottom: '6px'
                    }}
                    id="recommended-current-baseline"
                  >
                    Current Active Rate: {formatINR(currentPrice)} / night
                  </div>
                  <div
                    style={{
                      fontSize: '0.92rem',
                      color: isPositive ? 'var(--primary-dark)' : 'var(--danger)',
                      fontWeight: 700
                    }}
                    id="recommended-price-change"
                  >
                    {isPositive ? '+' : '-'}₹{Math.abs(priceDiff).toLocaleString('en-IN')} (
                    {isPositive ? '+' : ''}
                    {pct}%) vs Active Rate
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 16px',
                    marginBottom: '24px'
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: 'var(--text-secondary)',
                      marginBottom: '4px'
                    }}
                  >
                    Algorithm Rationale
                  </div>
                  <p
                    style={{
                      fontSize: '0.86rem',
                      color: 'var(--text-primary)',
                      lineHeight: 1.5,
                      margin: 0,
                      whiteSpace: 'pre-line'
                    }}
                    id="pricing-explanation-text"
                  >
                    {(Array.isArray(quote.explanations) && quote.explanations.length > 0
                      ? quote.explanations.map((e) => `• ${e}`).join('\n')
                      : '• Market conditions balanced; standard anchor pricing recommended.') +
                      `\n\n📌 Notice: This suggested rate is an algorithmic recommendation calculated from your base anchor (${formatINR(
                        basePrice
                      )}). It is only applied to your active listing when you explicitly click Approve.`}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  id="btn-approve-price"
                  style={{ width: '100%', fontSize: '1rem', fontWeight: 700 }}
                  disabled={approving || suggestedPrice === currentPrice}
                  onClick={handleApprovePrice}
                >
                  {approving
                    ? 'Approving Price on Server...'
                    : suggestedPrice === currentPrice
                      ? '✓ Current Rate Matches Recommendation'
                      : `Approve New Price (${formatINR(suggestedPrice)} / night)`}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-md"
                  id="btn-decline-price"
                  style={{ width: '100%', fontSize: '0.92rem', fontWeight: 600 }}
                  disabled={approving || suggestedPrice === currentPrice}
                  onClick={handleDeclinePrice}
                >
                  Dismiss / Keep Current Rate
                </button>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '4px'
                  }}
                >
                  <Link
                    to="/owner/price-history"
                    className="btn btn-outline btn-sm"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    View Price History Audit Log
                  </Link>
                </div>
              </div>
            </div>

            <div className="engine-notice-banner" style={{ marginBottom: 0 }}>
              <div className="engine-notice-text">
                <span style={{ fontSize: '1.2rem' }}>🔒</span>
                <div>
                  <strong>Owner Guard Active:</strong>{' '}
                  <span>
                    Prices are never modified automatically. You maintain full oversight and must
                    approve recommended updates.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}

