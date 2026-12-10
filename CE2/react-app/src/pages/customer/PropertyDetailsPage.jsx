import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CustomerLayout from '../../layouts/CustomerLayout';
import ApiClient from '../../services/api';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

function getAmenityIcon(amenity) {
  const a = String(amenity || '').toLowerCase();
  if (a.includes('wifi')) return '📶';
  if (a.includes('pool')) return '🏊';
  if (a.includes('park')) return '🚗';
  if (a.includes('air') || a.includes('ac')) return '❄️';
  if (a.includes('kitchen')) return '🍳';
  if (a.includes('garden') || a.includes('lawn')) return '🌿';
  if (a.includes('view') || a.includes('lake') || a.includes('beach')) return '🌅';
  if (a.includes('gym')) return '💪';
  if (a.includes('elevator')) return '🛗';
  if (a.includes('tv')) return '📺';
  if (a.includes('security') || a.includes('guard')) return '🔒';
  if (a.includes('power') || a.includes('backup')) return '⚡';
  if (a.includes('pet')) return '🐾';
  return '✓';
}

export default function PropertyDetailsPage() {
  const [searchParams] = useSearchParams();
  const propertyId = searchParams.get('id');

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorInfo, setErrorInfo] = useState(null);

  const loadProperty = useCallback(async () => {
    if (!propertyId) {
      setLoading(false);
      setProperty(null);
      setErrorInfo({
        title: 'No Property Selected',
        message: 'Please select a property from the catalog.'
      });
      return;
    }

    setLoading(true);
    setErrorInfo(null);
    try {
      const data = await ApiClient.getPropertyById(propertyId);
      setProperty(data);
      const propName = data?.name || data?.title || 'Property Details';
      document.title = `${propName} | DynamicRent`;
    } catch (err) {
      const is404 = err.status === 404;
      setProperty(null);
      setErrorInfo({
        title: is404 ? 'Property Not Found' : 'Unable to connect to the server. Please try again.',
        message: is404
          ? err.message || 'The requested property could not be located.'
          : 'Unable to connect to the server. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    document.title = 'Property Details | DynamicRent';
    loadProperty();
  }, [loadProperty]);

  const propName = property?.name || property?.title || 'Property Details';
  const propType = property?.type || property?.propertyType || 'Residence';
  const priceVal =
    property?.pricePerNight !== undefined
      ? property.pricePerNight
      : property?.currentPrice || 0;
  const isAvail = property?.status ? property.status === 'available' : true;
  const amenitiesList =
    Array.isArray(property?.amenities) && property.amenities.length > 0
      ? property.amenities
      : ['WiFi', 'Air Conditioning', 'Power Backup', 'Parking'];

  return (
    <CustomerLayout
      title={errorInfo ? errorInfo.title : property ? propName : 'Property Details'}
      backLink={{ to: '/customer/properties', label: '← Back to Properties' }}
      footerLabel="Property Details"
    >
      {loading && (
        <div id="property-details-loading" style={{ textAlign: 'center', padding: '60px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
            Loading property details...
          </p>
        </div>
      )}

      {!loading && errorInfo && (
        <div id="property-not-found" className="empty-state">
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
          <h3 id="error-state-title">{errorInfo.title}</h3>
          <p id="error-state-message">{errorInfo.message}</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              id="btn-retry-details"
              onClick={loadProperty}
            >
              Retry Connection
            </button>
            <Link to="/customer/properties" className="btn btn-primary btn-sm">
              Back to Properties
            </Link>
          </div>
        </div>
      )}

      {!loading && !errorInfo && property && (
        <div id="property-details-content" className="details-layout">
          <div>
            <div className="details-hero">
              <img
                id="details-image"
                src={property.image || PROPERTY_IMAGE_FALLBACK}
                alt={propName}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                marginBottom: '12px',
                flexWrap: 'wrap'
              }}
            >
              <h2 id="details-title" style={{ fontSize: '2rem' }}>
                {propName}
              </h2>
              <div
                id="details-rating-badge"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  color: '#b45309',
                  background: 'var(--accent-amber-light)',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid #fde68a'
                }}
              >
                <span>★</span>{' '}
                <span id="details-rating">
                  {property.rating ? property.rating.toFixed(1) : '4.8'}
                </span>{' '}
                <span
                  id="details-reviews"
                  style={{ fontWeight: 500, color: 'var(--text-secondary)' }}
                >
                  ({property.reviews || 0} reviews)
                </span>
              </div>
            </div>

            <div className="property-location" style={{ fontSize: '1rem', marginBottom: '24px' }}>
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
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span id="details-location">
                {property.area
                  ? `${property.area}, ${property.location}, India`
                  : property.location || 'India'}
              </span>
            </div>

            <div className="card" style={{ marginBottom: '26px', padding: '18px 24px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-around',
                  flexWrap: 'wrap',
                  gap: '16px',
                  textAlign: 'center'
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      fontWeight: 700
                    }}
                  >
                    Property Type
                  </div>
                  <div
                    id="details-type"
                    style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}
                  >
                    {propType}
                  </div>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '20px' }}>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      fontWeight: 700
                    }}
                  >
                    Guests
                  </div>
                  <div
                    id="details-guests"
                    style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}
                  >
                    {property.guests || 2} Guests
                  </div>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '20px' }}>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      fontWeight: 700
                    }}
                  >
                    Bedrooms
                  </div>
                  <div
                    id="details-bedrooms"
                    style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}
                  >
                    {property.bedrooms || 1} Bedrooms
                  </div>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '20px' }}>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      fontWeight: 700
                    }}
                  >
                    Bathrooms
                  </div>
                  <div
                    id="details-bathrooms"
                    style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}
                  >
                    {property.bathrooms || 1} Bathrooms
                  </div>
                </div>
              </div>
            </div>

            <div className="card" style={{ marginBottom: '26px' }}>
              <h3 style={{ marginBottom: '12px' }}>About this stay</h3>
              <p
                id="details-description"
                style={{ fontSize: '1rem', lineHeight: 1.75, color: 'var(--text-secondary)' }}
              >
                {property.description ||
                  'Experience a comfortable and relaxing stay at this verified rental.'}
              </p>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '18px' }}>Featured Amenities</h3>
              <div id="details-amenities" className="details-amenities">
                {amenitiesList.map((amenity) => (
                  <div className="amenity-item" key={amenity}>
                    <span>{getAmenityIcon(amenity)}</span> <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside>
            <div className="card booking-sidebar-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  marginBottom: '16px'
                }}
              >
                <div
                  id="details-price-container"
                  style={{
                    fontSize: '2rem',
                    fontWeight: 800,
                    fontFamily: 'var(--font-heading)',
                    color: 'var(--primary-green-dark)'
                  }}
                >
                  <span id="details-price">{formatINR(priceVal)}</span>{' '}
                  <span
                    style={{
                      fontSize: '0.92rem',
                      fontWeight: 500,
                      color: 'var(--text-secondary)'
                    }}
                  >
                    / night
                  </span>
                </div>
                <span
                  className={`badge ${isAvail ? 'badge-success' : 'badge-warning'}`}
                  id="details-status"
                >
                  {isAvail ? 'Available' : 'Unavailable'}
                </span>
              </div>

              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                Live demand-based rate confirmed for current season.
              </p>

              <div
                style={{
                  background: 'var(--surface-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px',
                  marginBottom: '24px'
                }}
              >
                <div
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    fontWeight: 700,
                    marginBottom: '4px'
                  }}
                >
                  Rate Protection
                </div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                  Best rate algorithm actively applied.
                </div>
              </div>

              {isAvail ? (
                <Link
                  to={`/customer/booking?id=${property.id || property._id}`}
                  className="btn btn-primary btn-full btn-lg"
                  id="details-book-btn"
                >
                  <span>Book Now</span>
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
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-full btn-lg"
                  id="details-book-btn"
                  disabled
                  aria-disabled="true"
                  style={{ opacity: 0.65, cursor: 'not-allowed' }}
                >
                  <span>Currently Unavailable</span>
                </button>
              )}

              <div
                style={{
                  textAlign: 'center',
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  marginTop: '14px'
                }}
              >
                Instant booking request with rate lock protection.
              </div>
            </div>
          </aside>
        </div>
      )}
    </CustomerLayout>
  );
}

