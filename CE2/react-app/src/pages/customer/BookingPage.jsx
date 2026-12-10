import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CustomerLayout from '../../layouts/CustomerLayout';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import ApiClient from '../../services/api';
import DateUtils from '../../utils/dateUtils';
import ValidationUtils from '../../utils/validation';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

export default function BookingPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const propertyId = searchParams.get('id');

  const [property, setProperty] = useState(null);
  const [existingBookings, setExistingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  const todayStr = useMemo(() => DateUtils.getTodayDateString(), []);
  const [checkIn, setCheckIn] = useState(() => DateUtils.getTodayDateString());
  const [checkOut, setCheckOut] = useState(() =>
    DateUtils.getTomorrowDateString(DateUtils.getTodayDateString())
  );
  const [guests, setGuests] = useState(1);

  const [formAlert, setFormAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [dynamicQuote, setDynamicQuote] = useState(null);

  const quoteTimerRef = useRef(null);

  const loadBookingPage = useCallback(async () => {
    if (!propertyId) {
      setLoading(false);
      setProperty(null);
      setPageError({
        title: 'No Property Selected',
        message: 'Please browse our properties catalog and select a property to book.'
      });
      return;
    }

    setLoading(true);
    setPageError(null);

    try {
      const custId = user?.id || user?._id || 'USR_DEMO';
      const [propData, custBookings] = await Promise.all([
        ApiClient.getPropertyById(propertyId),
        ApiClient.getBookings({ customerId: custId }).catch(() => [])
      ]);

      if (!propData) {
        setPageError({
          title: 'Property Not Found',
          message: `The requested property ID "${propertyId}" does not exist in our catalog.`
        });
        setProperty(null);
        return;
      }

      if (propData.status === 'unavailable') {
        setPageError({
          title: 'Property Currently Unavailable',
          message: 'This property is currently not accepting new booking requests.'
        });
        setProperty(null);
        return;
      }

      setProperty(propData);
      setExistingBookings(Array.isArray(custBookings) ? custBookings : []);
    } catch {
      setProperty(null);
      setPageError({
        title: 'Unable to connect to the server. Please try again.',
        message: 'Unable to connect to the server. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  }, [propertyId, user]);

  useEffect(() => {
    document.title = 'Book Property | DynamicRent';
    loadBookingPage();
  }, [loadBookingPage]);

  const nights = useMemo(
    () => DateUtils.calculateNights(checkIn, checkOut),
    [checkIn, checkOut]
  );

  const ratePerNight = property
    ? property.pricePerNight !== undefined
      ? property.pricePerNight
      : property.currentPrice || 0
    : 0;
  const subtotal = ratePerNight * nights;
  const totalPrice = subtotal;

  useEffect(() => {
    const propId = property?.id || property?._id;
    if (!propId || !checkIn || !checkOut || checkOut <= checkIn || nights < 1) {
      setDynamicQuote(null);
      return undefined;
    }

    if (quoteTimerRef.current) clearTimeout(quoteTimerRef.current);
    quoteTimerRef.current = setTimeout(async () => {
      try {
        const quote = await ApiClient.getPricingQuote(propId, checkIn, checkOut);
        setDynamicQuote(quote || null);
      } catch {
        setDynamicQuote(null);
      }
    }, 250);

    return () => {
      if (quoteTimerRef.current) clearTimeout(quoteTimerRef.current);
    };
  }, [property, checkIn, checkOut, nights]);

  const handleCheckInChange = (val) => {
    setFormAlert(null);
    setCheckIn(val);
    if (val) {
      const nextDay = DateUtils.getTomorrowDateString(val);
      if (!checkOut || checkOut <= val) {
        setCheckOut(nextDay);
      }
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setFormAlert(null);

    if (!property) {
      setFormAlert({ type: 'error', message: 'Property data is unavailable.' });
      return;
    }

    const validation = ValidationUtils.validateBooking({
      property,
      customer: user,
      checkIn,
      checkOut,
      guests,
      existingBookings
    });

    if (!validation.valid) {
      setFormAlert({ type: 'error', message: validation.error });
      return;
    }

    if (nights < 1) {
      setFormAlert({
        type: 'error',
        message: 'Check-out date must be at least 1 night after check-in date.'
      });
      return;
    }

    setSubmitting(true);
    try {
      const propId = property._id || property.id;
      const custId = user?.id || user?._id || user?.email;

      const created = await ApiClient.createBooking({
        propertyId: propId,
        customerId: custId,
        checkIn,
        checkOut,
        guests
      });

      setCreatedBooking(created);
      setExistingBookings((prev) => [created, ...prev]);
      toast.success('Booking request submitted successfully!');
    } catch (err) {
      setFormAlert({
        type: 'error',
        message:
          err.message || 'Unable to connect to DynamicRent server. Booking was NOT saved.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const maxGuests = property
    ? property.guests || (property.bedrooms ? Math.max(2, property.bedrooms * 2) : 4)
    : 4;
  const checkOutMin = checkIn ? DateUtils.getTomorrowDateString(checkIn) : DateUtils.getTomorrowDateString(todayStr);

  const propName = property?.name || property?.title || 'Untitled Stay';
  const propType = property?.type || property?.propertyType || 'Stay';

  return (
    <CustomerLayout
      title="Book Property"
      subtitle="Select your stay dates and guests to submit your booking request."
      backLink={{ to: '/customer/properties', label: '← Back to Properties' }}
      footerLabel="Customer Booking Checkout"
      mainMaxWidth="1040px"
    >
      {loading && (
        <div style={{ textAlign: 'center', padding: '60px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', marginTop: '14px' }}>
            Loading property booking options...
          </p>
        </div>
      )}

      {!loading && pageError && (
        <div id="booking-error-state" className="empty-state">
          <div
            className="empty-state-icon"
            style={{ background: 'var(--accent-rose-light)', color: 'var(--accent-rose)' }}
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
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <h3 id="booking-error-title">{pageError.title}</h3>
          <p id="booking-error-desc">{pageError.message}</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              id="btn-retry-booking"
              onClick={loadBookingPage}
            >
              Retry Connection
            </button>
            <Link to="/customer/properties" className="btn btn-primary btn-sm">
              Browse Other Properties
            </Link>
          </div>
        </div>
      )}

      {!loading && !pageError && property && (
        <div id="booking-content-grid" className="booking-grid">
          {/* LEFT SIDE: Property Information */}
          <aside className="booking-property-sidebar">
            <div className="card property-preview-card">
              <div className="preview-image-wrapper">
                <img
                  id="prop-preview-img"
                  src={property.image || PROPERTY_IMAGE_FALLBACK}
                  alt={propName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                  }}
                />
                <span className="badge badge-primary preview-badge" id="prop-preview-type">
                  {propType}
                </span>
              </div>

              <div className="preview-content">
                <div className="preview-header">
                  <h2 id="prop-preview-name" className="preview-title">
                    {propName}
                  </h2>
                  <div className="preview-rating">
                    <span>★</span>{' '}
                    <span id="prop-preview-rating">
                      {property.rating ? property.rating.toFixed(1) : '4.8'}
                    </span>
                    <span
                      id="prop-preview-reviews"
                      style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 500 }}
                    >
                      ({property.reviews || 0} reviews)
                    </span>
                  </div>
                </div>

                <div className="preview-location">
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
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span id="prop-preview-location">
                    {property.area
                      ? `${property.area}, ${property.location}, India`
                      : `${property.location || 'India'}`}
                  </span>
                </div>

                <div className="preview-specs-grid">
                  <div className="spec-pill">
                    <span className="spec-label">Capacity</span>
                    <strong id="prop-preview-maxguests">{maxGuests} Max Guests</strong>
                  </div>
                  <div className="spec-pill">
                    <span className="spec-label">Bedrooms</span>
                    <strong id="prop-preview-bedrooms">{property.bedrooms || 1} Beds</strong>
                  </div>
                  <div className="spec-pill">
                    <span className="spec-label">Bathrooms</span>
                    <strong id="prop-preview-bathrooms">{property.bathrooms || 1} Baths</strong>
                  </div>
                </div>

                <div className="preview-price-box">
                  <div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)',
                        fontWeight: 700
                      }}
                    >
                      Rate Per Night
                    </div>
                    <div className="preview-rate" id="prop-preview-price">
                      {formatINR(ratePerNight)}
                    </div>
                  </div>
                  <span className="badge badge-success" id="prop-preview-status">
                    {property.status === 'unavailable' ? 'Unavailable' : 'Available'}
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT SIDE: Booking Form & Live Breakdown */}
          <section className="booking-form-section">
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '20px',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1.45rem', marginBottom: '4px' }}>Reservation Details</h2>
                  <p style={{ fontSize: '0.9rem' }}>
                    Select check-in and check-out dates to calculate your stay pricing.
                  </p>
                </div>
                <span
                  className="badge badge-amber"
                  style={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Status: Initial Pending
                </span>
              </div>

              {formAlert && (
                <div
                  id="booking-alert"
                  className={`booking-alert-banner ${
                    formAlert.type === 'error' ? 'alert-danger' : 'alert-warning'
                  }`}
                >
                  {formAlert.message}
                </div>
              )}

              <form id="booking-form" onSubmit={handleBookingSubmit}>
                <div className="form-row-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="checkin-date">
                      Check-in Date <span style={{ color: 'var(--accent-rose)' }}>*</span>
                    </label>
                    <input
                      type="date"
                      id="checkin-date"
                      className="form-control"
                      min={todayStr}
                      value={checkIn}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      required
                    />
                    <span
                      className="field-hint"
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        marginTop: '4px',
                        display: 'block'
                      }}
                    >
                      Select arrival date (today or future)
                    </span>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-date">
                      Check-out Date <span style={{ color: 'var(--accent-rose)' }}>*</span>
                    </label>
                    <input
                      type="date"
                      id="checkout-date"
                      className="form-control"
                      min={checkOutMin}
                      value={checkOut}
                      onChange={(e) => {
                        setFormAlert(null);
                        setCheckOut(e.target.value);
                      }}
                      required
                    />
                    <span
                      className="field-hint"
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        marginTop: '4px',
                        display: 'block'
                      }}
                    >
                      Must be after check-in date
                    </span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="guest-count">
                    Number of Guests <span style={{ color: 'var(--accent-rose)' }}>*</span>
                  </label>
                  <select
                    id="guest-count"
                    className="form-control"
                    value={guests}
                    onChange={(e) => {
                      setFormAlert(null);
                      setGuests(parseInt(e.target.value, 10));
                    }}
                    required
                  >
                    {Array.from({ length: maxGuests }, (_, idx) => idx + 1).map((num) => (
                      <option key={num} value={num}>
                        {num === 1
                          ? '1 Guest'
                          : `${num} Guests${num === maxGuests ? ' (Max)' : ''}`}
                      </option>
                    ))}
                  </select>
                  <span
                    id="guest-limit-hint"
                    className="field-hint"
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      marginTop: '4px',
                      display: 'block'
                    }}
                  >
                    Maximum {maxGuests} guests allowed for this property.
                  </span>
                </div>

                <div className="price-summary-container">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '12px'
                    }}
                  >
                    <h3 style={{ fontSize: '1.1rem' }}>Price Breakdown</h3>
                    <span className="badge badge-primary" id="nights-live-badge">
                      {nights === 1 ? '1 Night' : `${nights} Nights`}
                    </span>
                  </div>

                  <div className="price-breakdown-box">
                    <div className="breakdown-row">
                      <span>Price per night</span>
                      <strong id="summary-price-night">{formatINR(ratePerNight)}</strong>
                    </div>
                    <div className="breakdown-row">
                      <span>Number of nights</span>
                      <strong id="summary-nights">
                        {nights === 1 ? '1 night' : `${nights} nights`}
                      </strong>
                    </div>
                    <div className="breakdown-row">
                      <span>Subtotal</span>
                      <strong id="summary-subtotal">{formatINR(subtotal)}</strong>
                    </div>
                    <div className="breakdown-row">
                      <span>Cleaning Fee</span>
                      <span>₹0</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Service Fee</span>
                      <span>₹0</span>
                    </div>
                    <div className="breakdown-row total">
                      <span>Total Price</span>
                      <span
                        id="summary-total-price"
                        style={{ color: 'var(--primary-green-dark)', fontSize: '1.35rem' }}
                      >
                        {formatINR(totalPrice)}
                      </span>
                    </div>
                  </div>

                  {dynamicQuote && (
                    <div
                      id="dynamic-pricing-notice"
                      style={{
                        marginTop: '14px',
                        padding: '12px',
                        background: 'rgba(16, 185, 129, 0.08)',
                        border: '1px dashed var(--primary-green, #10b981)',
                        borderRadius: '8px'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontWeight: 600,
                            fontSize: '0.85rem',
                            color: 'var(--primary-green-dark, #059669)'
                          }}
                        >
                          <span>⚡</span> Market Suggested Rate:
                        </span>
                        <span
                          id="dynamic-suggested-rate"
                          style={{
                            fontWeight: 700,
                            fontSize: '0.92rem',
                            color: 'var(--primary-green-dark, #059669)'
                          }}
                        >
                          {(() => {
                            const nightly =
                              dynamicQuote.suggestedPricePerNight ||
                              dynamicQuote.calculatedPrice ||
                              dynamicQuote.basePrice;
                            const estTotal =
                              dynamicQuote.totalEstimatedPrice ||
                              (nightly ? nightly * nights : null);
                            return `${formatINR(nightly)}/night${
                              estTotal ? ` (Est. ${formatINR(estTotal)})` : ''
                            }`;
                          })()}
                        </span>
                      </div>
                      <div
                        id="dynamic-notice-text"
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-muted, #64748b)',
                          marginTop: '5px'
                        }}
                      >
                        {dynamicQuote.notice
                          ? `${dynamicQuote.notice} Reservation total is charged at standard rate above.`
                          : 'Dynamic market suggestion. Your reservation is billed at the standard rate shown above.'}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--text-muted)',
                      marginTop: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>🔒</span>
                    <span>
                      Price snapshot is locked upon submission and unaffected by future rate
                      changes.
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full btn-lg"
                  id="submit-booking-btn"
                  disabled={submitting}
                  style={{ marginTop: '20px' }}
                >
                  <span>{submitting ? 'Submitting Request...' : 'Submit Booking Request'}</span>
                  {!submitting && (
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
                  )}
                </button>
              </form>
            </div>
          </section>
        </div>
      )}

      {/* Booking Success Modal Overlay */}
      {createdBooking && (
        <div id="booking-success-modal" className="modal-overlay">
          <div className="modal-card">
            <div className="success-icon-circle">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <h2 style={{ fontSize: '1.6rem', marginBottom: '8px' }}>Booking Request Submitted!</h2>
            <p
              style={{
                fontSize: '0.95rem',
                color: 'var(--text-secondary)',
                marginBottom: '24px'
              }}
            >
              Your reservation request has been created with status <strong>Pending</strong>. The
              owner will review and confirm your stay.
            </p>

            <div className="success-details-box">
              <div className="success-detail-row">
                <span className="detail-label">Booking ID</span>
                <strong className="detail-value" id="success-booking-id">
                  {createdBooking.id || createdBooking._id || 'Pending'}
                </strong>
              </div>
              <div className="success-detail-row">
                <span className="detail-label">Property</span>
                <strong className="detail-value" id="success-prop-name">
                  {createdBooking.propertyName ||
                    createdBooking.propertyId?.title ||
                    createdBooking.propertyId?.name ||
                    propName}
                </strong>
              </div>
              <div className="success-detail-row">
                <span className="detail-label">Stay Dates</span>
                <span className="detail-value" id="success-dates">
                  {DateUtils.formatDate(createdBooking.checkIn)} →{' '}
                  {DateUtils.formatDate(createdBooking.checkOut)}
                </span>
              </div>
              <div className="success-detail-row">
                <span className="detail-label">Guests &amp; Nights</span>
                <span className="detail-value" id="success-guests-nights">
                  {(() => {
                    const gNum = createdBooking.guests || 1;
                    const nNum =
                      createdBooking.nights ||
                      DateUtils.calculateNights(createdBooking.checkIn, createdBooking.checkOut) ||
                      1;
                    return `${gNum === 1 ? '1 Guest' : `${gNum} Guests`} • ${
                      nNum === 1 ? '1 Night' : `${nNum} Nights`
                    }`;
                  })()}
                </span>
              </div>
              <div className="success-detail-row">
                <span className="detail-label">Total Price</span>
                <strong
                  className="detail-value"
                  style={{ color: 'var(--primary-green-dark)', fontSize: '1.1rem' }}
                  id="success-total-price"
                >
                  {formatINR(createdBooking.totalPrice || 0)}
                </strong>
              </div>
              <div
                className="success-detail-row"
                style={{ borderBottom: 'none', paddingBottom: 0 }}
              >
                <span className="detail-label">Initial Status</span>
                <span className="badge badge-warning" id="success-status">
                  🟡 {createdBooking.status || 'Pending'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
              <Link to="/customer/my-bookings" className="btn btn-primary btn-full" style={{ flex: 1 }}>
                <span>View My Bookings</span>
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
              <Link
                to="/customer/properties"
                className="btn btn-secondary btn-full"
                style={{ flex: 1 }}
              >
                <span>Explore More</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </CustomerLayout>
  );
}

