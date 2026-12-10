import { Link } from 'react-router-dom';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../utils/priceUtils';

export default function PropertyCard({ property, variant = 'catalog', viewHref = '/login' }) {
  const propId = property.id || property._id;
  const propName = property.name || property.title || 'Untitled Stay';
  const propType = property.type || property.propertyType || 'Stay';
  const priceVal =
    property.pricePerNight !== undefined
      ? property.pricePerNight
      : property.currentPrice || 0;
  const rating = typeof property.rating === 'number' ? property.rating.toFixed(1) : '4.8';
  const reviewsCount = property.reviews || 48;
  const guests = property.guests || 2;
  const bedrooms = property.bedrooms !== undefined ? property.bedrooms : 1;
  const bathrooms = property.bathrooms !== undefined ? property.bathrooms : 1;

  const locationLabel =
    variant === 'catalog' && property.area
      ? `${property.area}, ${property.location}`
      : property.location || (variant === 'landing' ? 'Location unavailable' : 'India');

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
  };

  let badgeElement = null;
  if (variant === 'landing') {
    badgeElement = <span className="badge badge-success property-badge">{propType}</span>;
  } else if (property.rating >= 4.8) {
    badgeElement = <span className="badge badge-success property-badge">Top Rated</span>;
  } else if (propType === 'Villa') {
    badgeElement = <span className="badge badge-primary property-badge">Luxury Stay</span>;
  } else {
    badgeElement = <span className="badge badge-info property-badge">{propType}</span>;
  }

  return (
    <div className="property-card" id={variant === 'catalog' ? `card-${propId}` : undefined}>
      <div className="property-image-wrapper">
        <img
          src={property.image || PROPERTY_IMAGE_FALLBACK}
          alt={propName}
          loading="lazy"
          onError={handleImgError}
        />
        {badgeElement}
        <div className="property-rating">
          <span>★</span> {rating}
        </div>
      </div>

      <div className="property-content">
        <div className="property-location">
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
          {locationLabel}
        </div>

        <h3 className="property-title">{propName}</h3>

        {variant === 'landing' ? (
          <div className="property-features">
            <span>
              {bedrooms} {bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}
            </span>{' '}
            •{' '}
            <span>
              {bathrooms} {bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}
            </span>
          </div>
        ) : (
          <div className="property-features">
            <span>{propType}</span> • <span>{guests} Guests</span> • <span>{bedrooms} Bed</span> •{' '}
            <span>({reviewsCount} reviews)</span>
          </div>
        )}

        <div className="property-footer">
          {variant === 'landing' ? (
            <>
              <div className="property-price">
                {formatINR(priceVal)} <span>/ night</span>
              </div>
              <Link to={viewHref} className="btn btn-secondary btn-sm">
                View Property
              </Link>
            </>
          ) : (
            <>
              <div>
                <div className="property-price">
                  {formatINR(priceVal)} <span>/ night</span>
                </div>
                <span
                  style={{
                    fontSize: '0.76rem',
                    color: 'var(--primary-green-dark)',
                    fontWeight: 600
                  }}
                >
                  ✓ Available
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <Link
                  to={`/customer/property-details?id=${propId}`}
                  className="btn btn-secondary btn-sm"
                  id={`btn-view-${propId}`}
                >
                  Details
                </Link>
                <Link
                  to={`/customer/booking?id=${propId}`}
                  className="btn btn-primary btn-sm"
                  id={`btn-book-${propId}`}
                >
                  Book Now
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

