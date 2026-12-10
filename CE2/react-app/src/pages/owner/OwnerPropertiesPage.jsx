import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OwnerLayout from '../../layouts/OwnerLayout';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import ApiClient from '../../services/api';
import { PROPERTY_IMAGE_FALLBACK, formatINR } from '../../utils/priceUtils';

const INITIAL_FORM = {
  id: '',
  title: '',
  location: '',
  propertyType: 'Apartment',
  pricePerNight: '',
  bedrooms: 1,
  bathrooms: 1,
  description: '',
  image: '',
  amenities: ''
};

export default function OwnerPropertiesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const ownerId = user?.id || user?._id || 'OWN001';

  const [properties, setProperties] = useState([]);
  const [confirmedBookings, setConfirmedBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadOwnerProperties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const allProps = await ApiClient.getProperties({ ownerId });
      const filteredProps = (Array.isArray(allProps) ? allProps : []).filter(
        (p) => String(p.ownerId).trim() === String(ownerId).trim()
      );
      setProperties(filteredProps);

      try {
        const bookings = await ApiClient.getBookings();
        setConfirmedBookings(
          Array.isArray(bookings)
            ? bookings.filter((b) => (b.status || '').toLowerCase() === 'confirmed')
            : []
        );
      } catch {
        setConfirmedBookings([]);
      }
    } catch {
      setProperties([]);
      setError('Unable to connect to the server. Please try again.');
      toast.error('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [ownerId, toast]);

  useEffect(() => {
    document.title = 'My Properties | DynamicRent';
    loadOwnerProperties();
  }, [loadOwnerProperties]);

  const openAddModal = () => {
    setFormState(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (prop) => {
    setFormState({
      id: String(prop._id || prop.id),
      title: prop.title || prop.name || '',
      location: prop.location || '',
      propertyType: prop.propertyType || prop.type || 'Apartment',
      pricePerNight: String(prop.pricePerNight || prop.currentPrice || ''),
      bedrooms: prop.bedrooms !== undefined ? prop.bedrooms : 1,
      bathrooms: prop.bathrooms !== undefined ? prop.bathrooms : 1,
      description: prop.description || '',
      image: prop.image || '',
      amenities: Array.isArray(prop.amenities) ? prop.amenities.join(', ') : ''
    });
    setModalOpen(true);
  };

  const handleSaveProperty = async (e) => {
    e.preventDefault();

    const title = formState.title.trim();
    const location = formState.location.trim();
    const description = formState.description.trim();
    const price = Number(formState.pricePerNight);

    if (title.length < 3) {
      toast.warning('Title must be at least 3 characters long.');
      return;
    }
    if (description.length < 10) {
      toast.warning('Description must be at least 10 characters long.');
      return;
    }
    if (Number.isNaN(price) || price <= 0) {
      toast.warning('Price per night must be a positive number.');
      return;
    }

    const amenities = formState.amenities
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const payload = {
      title,
      description,
      location,
      propertyType: formState.propertyType,
      pricePerNight: price,
      bedrooms: Math.max(0, parseInt(formState.bedrooms, 10) || 1),
      bathrooms: Math.max(0, parseInt(formState.bathrooms, 10) || 1),
      ownerId,
      amenities
    };
    if (formState.image.trim()) {
      payload.image = formState.image.trim();
    }

    setSaving(true);
    try {
      if (formState.id) {
        await ApiClient.updateProperty(formState.id, payload);
        toast.success(`"${title}" updated successfully!`);
      } else {
        await ApiClient.createProperty(payload);
        toast.success(`"${title}" listed successfully!`);
      }
      setModalOpen(false);
      await loadOwnerProperties();
    } catch (err) {
      toast.error(err.message || 'Failed to save property to backend.');
    } finally {
      setSaving(false);
    }
  };

  const openDeleteModal = (prop) => {
    setDeleteTarget(prop);
    setDeleteError('');
    setDeleting(false);
  };

  const confirmDeleteProperty = async () => {
    if (!deleteTarget) return;
    const propId = String(deleteTarget._id || deleteTarget.id);
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await ApiClient.deleteProperty(propId);
      setDeleteTarget(null);
      toast.success(res.message || 'Property deleted successfully.');
      await loadOwnerProperties();
    } catch (err) {
      const msg = err.message || 'Failed to delete property. Server may be offline.';
      setDeleteError(msg);
      toast.error(msg);
      setDeleting(false);
    }
  };

  const subtitleText = error
    ? 'Server connection unavailable.'
    : loading
      ? 'Manage listings, view occupancy metrics, and inspect dynamic rates.'
      : properties.length === 0
        ? 'No listings currently registered under this owner account.'
        : `Showing ${properties.length} active ${
            properties.length === 1 ? 'listing' : 'listings'
          } in your portfolio.`;

  return (
    <OwnerLayout
      title="My Properties"
      subtitle="Portfolio overview with current dynamic pricing, occupancy rates, and demand tiers."
    >
      <div
        className="section-header-row"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div>
          <h2 className="section-title">Portfolio Listings</h2>
          <p className="section-subtitle" id="portfolio-subtitle">
            {subtitleText}
          </p>
        </div>
        <div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
            <span>+ Add New Listing</span>
          </button>
        </div>
      </div>

      {loading && (
        <div id="properties-loading-state" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '14px' }}>
            Loading your portfolio listings from server...
          </p>
        </div>
      )}

      {!loading && error && (
        <div id="properties-api-error-state" className="empty-state">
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
          <h3 id="properties-api-error-title" style={{ color: '#991b1b' }}>
            Unable to connect to the server. Please try again.
          </h3>
          <p
            id="properties-api-error-message"
            style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}
          >
            {error}
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadOwnerProperties}>
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && properties.length === 0 && (
        <div id="properties-empty-state" className="empty-state">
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
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <h3>No properties registered yet.</h3>
          <p>You haven&apos;t listed any properties under this owner account yet.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
            + Add Your First Listing
          </button>
        </div>
      )}

      {!loading && !error && properties.length > 0 && (
        <div className="performance-grid" id="owner-properties-grid">
          {properties.map((prop) => {
            const propId = String(prop._id || prop.id);
            const title = prop.title || prop.name || 'Untitled Property';
            const type = prop.propertyType || prop.type || 'Stay';
            const location = prop.location || 'India';
            const currentRate = prop.pricePerNight || prop.currentPrice || 0;
            const baseRate = prop.basePrice || currentRate;

            const confirmedForProp = confirmedBookings.filter((b) => {
              if (!b.propertyId) return false;
              const bPropId =
                typeof b.propertyId === 'object'
                  ? String(b.propertyId._id || b.propertyId.id)
                  : String(b.propertyId);
              return bPropId === propId;
            });

            const confirmedCount = confirmedForProp.length;
            let occupancyRate = 20;
            if (confirmedCount === 1) occupancyRate = 45;
            else if (confirmedCount === 2) occupancyRate = 70;
            else if (confirmedCount >= 3) occupancyRate = 90;

            const demandScore = Math.min(100, Math.round(occupancyRate * 0.75 + confirmedCount * 15));
            const demandTier = demandScore >= 70 ? 'High' : demandScore >= 40 ? 'Moderate' : 'Low';
            const demandBadgeClass = demandScore >= 70 ? 'badge-primary' : 'badge-neutral';

            return (
              <div className="performance-card" id={`prop-card-${propId}`} key={propId}>
                <div className="performance-media">
                  <img
                    src={prop.image || PROPERTY_IMAGE_FALLBACK}
                    alt={title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PROPERTY_IMAGE_FALLBACK;
                    }}
                  />
                  <span className="badge badge-primary performance-badge-left">{type}</span>
                  <div className="performance-badge-right">
                    <span className={`badge ${demandBadgeClass}`}>
                      {demandTier} ({demandScore}/100)
                    </span>
                  </div>
                </div>

                <div className="performance-body">
                  <div>
                    <h3 className="performance-title">{title}</h3>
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
                      <span>{location}, India</span>
                    </div>
                  </div>

                  <div className="performance-stats-strip">
                    <div className="perf-stat-item">
                      <span className="perf-stat-label">Occupancy</span>
                      <strong
                        className="perf-stat-val"
                        style={{ color: 'var(--owner-primary-dark)' }}
                      >
                        {occupancyRate}%
                      </strong>
                    </div>
                    <div className="perf-stat-item">
                      <span className="perf-stat-label">Confirmed</span>
                      <strong className="perf-stat-val">{confirmedCount}</strong>
                    </div>
                    <div className="perf-stat-item">
                      <span className="perf-stat-label">Demand</span>
                      <strong className="perf-stat-val">{demandScore}/100</strong>
                    </div>
                  </div>

                  <div className="performance-footer">
                    <div>
                      <div className="performance-price">
                        {formatINR(currentRate)} <span>/ night</span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Base Rate: {formatINR(baseRate)}
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        alignItems: 'center',
                        flexWrap: 'wrap'
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditModal(prop)}
                      >
                        Edit
                      </button>
                      <Link to={`/owner/pricing?id=${propId}`} className="btn btn-primary btn-sm">
                        Tune Rate
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-delete-property"
                        onClick={() => openDeleteModal(prop)}
                        style={{
                          background: '#fee2e2',
                          color: '#dc2626',
                          border: '1px solid #fecaca',
                          fontWeight: 500
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Property Modal */}
      {modalOpen && (
        <div id="owner-property-modal" className="modal-overlay">
          <div
            className="modal-card"
            style={{
              maxWidth: '620px',
              textAlign: 'left',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '18px',
                borderBottom: '1px solid var(--border)',
                paddingBottom: '12px'
              }}
            >
              <h2
                style={{
                  fontSize: '1.25rem',
                  margin: 0,
                  fontFamily: "var(--font-heading, 'Outfit', sans-serif)"
                }}
                id="modal-property-heading"
              >
                {formState.id ? `Edit Listing: ${formState.title}` : 'Add New Listing'}
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setModalOpen(false)}
                style={{ padding: '4px 8px', borderRadius: '50%' }}
              >
                ✕
              </button>
            </div>

            <form id="owner-property-form" onSubmit={handleSaveProperty}>
              <div className="form-group">
                <label className="form-label" htmlFor="form-prop-title">
                  Property Title *
                </label>
                <input
                  type="text"
                  id="form-prop-title"
                  className="form-control"
                  placeholder="e.g. Hyderabad Luxury Villa"
                  value={formState.title}
                  onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                  required
                  minLength={3}
                  maxLength={120}
                />
                <small style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                  Between 3 and 120 characters
                </small>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="form-prop-location">
                    Location (City) *
                  </label>
                  <input
                    type="text"
                    id="form-prop-location"
                    className="form-control"
                    placeholder="e.g. Hyderabad"
                    value={formState.location}
                    onChange={(e) => setFormState((s) => ({ ...s, location: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="form-prop-type">
                    Property Type *
                  </label>
                  <select
                    id="form-prop-type"
                    className="form-control"
                    value={formState.propertyType}
                    onChange={(e) => setFormState((s) => ({ ...s, propertyType: e.target.value }))}
                    required
                  >
                    <option value="Apartment">Apartment</option>
                    <option value="Villa">Villa</option>
                    <option value="House">House</option>
                    <option value="Studio">Studio</option>
                    <option value="Condo">Condo</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="form-prop-price">
                    Price Per Night (₹) *
                  </label>
                  <input
                    type="number"
                    id="form-prop-price"
                    className="form-control"
                    placeholder="3000"
                    min="1"
                    step="50"
                    value={formState.pricePerNight}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, pricePerNight: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="form-prop-bedrooms">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    id="form-prop-bedrooms"
                    className="form-control"
                    min="0"
                    step="1"
                    value={formState.bedrooms}
                    onChange={(e) => setFormState((s) => ({ ...s, bedrooms: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="form-prop-bathrooms">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    id="form-prop-bathrooms"
                    className="form-control"
                    min="0"
                    step="1"
                    value={formState.bathrooms}
                    onChange={(e) => setFormState((s) => ({ ...s, bathrooms: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="form-prop-description">
                  Description *
                </label>
                <textarea
                  id="form-prop-description"
                  className="form-control"
                  rows={3}
                  placeholder="Describe the property features, proximity, views, etc. (min 10 characters)"
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  required
                  minLength={10}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="form-prop-image">
                  Image URL
                </label>
                <input
                  type="url"
                  id="form-prop-image"
                  className="form-control"
                  placeholder="https://images.unsplash.com/..."
                  value={formState.image}
                  onChange={(e) => setFormState((s) => ({ ...s, image: e.target.value }))}
                />
                <small style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                  Leave blank for default high-resolution image
                </small>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="form-prop-amenities">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  id="form-prop-amenities"
                  className="form-control"
                  placeholder="e.g. WiFi, Pool, AC, Parking, Kitchen"
                  value={formState.amenities}
                  onChange={(e) => setFormState((s) => ({ ...s, amenities: e.target.value }))}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  justifyContent: 'flex-end',
                  marginTop: '20px',
                  borderTop: '1px solid var(--border)',
                  paddingTop: '14px'
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  id="btn-save-property"
                  disabled={saving}
                >
                  {saving
                    ? formState.id
                      ? 'Updating...'
                      : 'Creating...'
                    : formState.id
                      ? 'Update Listing'
                      : 'Create Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Property Confirmation Modal */}
      {deleteTarget && (
        <div
          id="delete-property-modal"
          className="modal-overlay"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 1000
          }}
        >
          <div
            className="modal-card"
            style={{
              maxWidth: '440px',
              textAlign: 'left',
              background: '#fff',
              borderRadius: '12px',
              padding: '24px',
              boxShadow:
                '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: '#fee2e2',
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </div>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 600, margin: 0, color: '#111827' }}>
                  Delete Property
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: '2px 0 0' }}>
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <p
              id="delete-property-confirm-text"
              style={{
                fontSize: '0.92rem',
                color: '#374151',
                marginBottom: '16px',
                lineHeight: 1.5
              }}
            >
              Are you sure you want to permanently delete{' '}
              <strong id="delete-property-name">
                &quot;{deleteTarget.title || deleteTarget.name}&quot;
              </strong>
              ?
            </p>

            {deleteError && (
              <div
                id="delete-modal-error"
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  marginBottom: '16px'
                }}
              >
                {deleteError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                id="btn-cancel-delete"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-sm"
                id="btn-confirm-delete"
                disabled={deleting}
                onClick={confirmDeleteProperty}
                style={{
                  background: '#dc2626',
                  color: '#fff',
                  border: '1px solid #dc2626',
                  fontWeight: 500
                }}
              >
                {deleting ? 'Deleting...' : 'Delete Property'}
              </button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}

