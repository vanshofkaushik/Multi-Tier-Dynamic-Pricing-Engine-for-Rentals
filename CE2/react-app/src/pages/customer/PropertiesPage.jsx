import { useCallback, useEffect, useMemo, useState } from 'react';
import CustomerLayout from '../../layouts/CustomerLayout';
import PropertyCard from '../../components/PropertyCard';
import { useAuth } from '../../hooks/useAuth';
import ApiClient from '../../services/api';

export default function PropertiesPage() {
  const { user } = useAuth();
  const [allProperties, setAllProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('all');
  const [sortType, setSortType] = useState('recommended');

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const list = await ApiClient.getProperties();
      setAllProperties(Array.isArray(list) ? list : []);
    } catch {
      setAllProperties([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Find Your Perfect Stay | DynamicRent';
    fetchProperties();
  }, [fetchProperties]);

  const resetAllFilters = () => {
    setSearchTerm('');
    setSelectedType('all');
    setSelectedLocation('all');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('all');
    setSortType('recommended');
  };

  const filteredProperties = useMemo(() => {
    const trimmedSearch = searchTerm.trim().toLowerCase();
    const minP = minPrice !== '' ? parseFloat(minPrice) : null;
    const maxP = maxPrice !== '' ? parseFloat(maxPrice) : null;
    const minR = minRating !== 'all' ? parseFloat(minRating) : null;

    const filtered = allProperties.filter((property) => {
      if (trimmedSearch) {
        const nameMatch = property.name?.toLowerCase().includes(trimmedSearch);
        const locMatch = property.location?.toLowerCase().includes(trimmedSearch);
        const areaMatch = property.area?.toLowerCase().includes(trimmedSearch);
        const typeMatch = property.type?.toLowerCase().includes(trimmedSearch);
        if (!nameMatch && !locMatch && !areaMatch && !typeMatch) return false;
      }

      if (
        selectedType !== 'all' &&
        (property.type || '').toLowerCase() !== selectedType.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedLocation !== 'all' &&
        (property.location || '').toLowerCase() !== selectedLocation.toLowerCase()
      ) {
        return false;
      }

      const price = property.currentPrice || property.pricePerNight || 0;
      if (minP !== null && !Number.isNaN(minP) && price < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && price > maxP) return false;

      if (minR !== null && !Number.isNaN(minR) && (property.rating || 4.8) < minR) {
        return false;
      }

      return true;
    });

    const sorted = [...filtered];
    switch (sortType) {
      case 'price-asc':
        sorted.sort(
          (a, b) => (a.currentPrice || a.pricePerNight || 0) - (b.currentPrice || b.pricePerNight || 0)
        );
        break;
      case 'price-desc':
        sorted.sort(
          (a, b) => (b.currentPrice || b.pricePerNight || 0) - (a.currentPrice || a.pricePerNight || 0)
        );
        break;
      case 'rating-desc':
        sorted.sort((a, b) => (b.rating || 4.8) - (a.rating || 4.8));
        break;
      case 'recommended':
      default:
        break;
    }

    return sorted;
  }, [allProperties, searchTerm, selectedType, selectedLocation, minPrice, maxPrice, minRating, sortType]);

  const resultsCountText = error
    ? 'Server connection unavailable (0 properties)'
    : loading
      ? 'Loading available properties...'
      : `Showing ${filteredProperties.length} of ${allProperties.length} available properties`;

  return (
    <CustomerLayout
      title="Find Your Perfect Stay"
      subtitle={`Welcome back, ${user?.name || 'Customer'}`}
      footerLabel="Customer Properties"
    >
      {/* Search & Filter Card */}
      <div className="filter-card">
        <div className="search-row">
          <div className="search-input-wrapper">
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
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              id="search-input"
              className="form-control"
              placeholder="Search by property name or location..."
              autoComplete="off"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ minWidth: '200px' }}>
            <select
              id="sort-select"
              className="form-control"
              title="Sort Properties"
              value={sortType}
              onChange={(e) => setSortType(e.target.value)}
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Rating: High to Low</option>
            </select>
          </div>
        </div>

        <div className="filter-grid">
          <div>
            <label
              className="form-label"
              htmlFor="type-filter"
              style={{ fontSize: '0.82rem' }}
            >
              Property Type
            </label>
            <select
              id="type-filter"
              className="form-control"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="Apartment">Apartment</option>
              <option value="Villa">Villa</option>
              <option value="House">House</option>
              <option value="Studio">Studio</option>
            </select>
          </div>

          <div>
            <label
              className="form-label"
              htmlFor="location-filter"
              style={{ fontSize: '0.82rem' }}
            >
              Location
            </label>
            <select
              id="location-filter"
              className="form-control"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
              <option value="all">All Locations</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Bangalore">Bangalore</option>
              <option value="Pune">Pune</option>
              <option value="Delhi">Delhi</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Chennai">Chennai</option>
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="min-price" style={{ fontSize: '0.82rem' }}>
              Min Price (₹)
            </label>
            <input
              type="number"
              id="min-price"
              className="form-control"
              placeholder="₹ Min"
              min="0"
              step="500"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="max-price" style={{ fontSize: '0.82rem' }}>
              Max Price (₹)
            </label>
            <input
              type="number"
              id="max-price"
              className="form-control"
              placeholder="₹ Max"
              min="0"
              step="500"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>

          <div>
            <label
              className="form-label"
              htmlFor="rating-filter"
              style={{ fontSize: '0.82rem' }}
            >
              Min Rating
            </label>
            <select
              id="rating-filter"
              className="form-control"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
            >
              <option value="all">All Ratings</option>
              <option value="3">3+ Stars</option>
              <option value="4">4+ Stars</option>
              <option value="4.5">4.5+ Stars</option>
            </select>
          </div>
        </div>

        <div className="filter-actions">
          <div className="filter-results-count" id="results-count-text">
            {resultsCountText}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            id="reset-filters-btn"
            onClick={resetAllFilters}
          >
            Reset Filters
          </button>
        </div>
      </div>

      {loading && (
        <div id="loading-indicator" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Loading properties...</p>
        </div>
      )}

      {!loading && error && (
        <div id="backend-error-state" className="empty-state">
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
          <h3 id="backend-error-title" style={{ color: '#991b1b' }}>
            Unable to connect to the server. Please try again.
          </h3>
          <p
            id="backend-error-message"
            style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}
          >
            Unable to connect to the server. Please try again.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={fetchProperties}>
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && filteredProperties.length === 0 && (
        <div id="empty-state" className="empty-state">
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
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <h3>No properties found.</h3>
          <p>Try changing your search or filters to discover available stays.</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={resetAllFilters}
          >
            Clear All Filters
          </button>
        </div>
      )}

      {!loading && !error && filteredProperties.length > 0 && (
        <div id="properties-container" className="properties-grid">
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property.id || property._id}
              property={property}
              variant="catalog"
            />
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}

