import AuthService from './authService';

/**
 * DynamicRent - Centralized API Service
 * Connects the React frontend to the existing Node.js + Express backend.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

/**
 * Normalize a property object from MongoDB Atlas into a format compatible
 * with all DynamicRent frontend components.
 */
export function normalizeProperty(prop) {
  if (!prop || typeof prop !== 'object') return null;

  const idStr = prop._id ? String(prop._id) : (prop.id || '');
  const titleStr = prop.title || prop.name || 'Untitled Property';
  const typeStr = prop.propertyType || prop.type || 'Stay';
  const currentPrice =
    typeof prop.currentPrice === 'number'
      ? prop.currentPrice
      : typeof prop.pricePerNight === 'number'
        ? prop.pricePerNight
        : 0;
  const basePrice =
    typeof prop.basePrice === 'number'
      ? prop.basePrice
      : typeof prop.pricePerNight === 'number'
        ? prop.pricePerNight
        : currentPrice;

  return {
    ...prop,
    id: idStr,
    _id: idStr,
    title: titleStr,
    name: titleStr,
    propertyType: typeStr,
    type: typeStr,
    basePrice,
    currentPrice,
    pricePerNight: currentPrice
  };
}

/**
 * Normalize a booking document from MongoDB Atlas.
 */
export function normalizeBooking(booking) {
  if (!booking || typeof booking !== 'object') return null;

  const idStr = booking._id ? String(booking._id) : (booking.id || '');
  const normalized = {
    ...booking,
    id: idStr,
    _id: idStr
  };

  if (normalized.propertyId && typeof normalized.propertyId === 'object') {
    normalized.propertyId = normalizeProperty(normalized.propertyId);
    normalized.propertyName = normalized.propertyId.name || normalized.propertyName;
    normalized.propertyLocation = normalized.propertyId.location || normalized.propertyLocation;
    normalized.propertyImage = normalized.propertyId.image || normalized.propertyImage;
    normalized.pricePerNight =
      normalized.propertyId.pricePerNight !== undefined
        ? normalized.propertyId.pricePerNight
        : normalized.pricePerNight;
  }

  return normalized;
}

/**
 * Internal HTTP request helper with JWT Authorization header, cache-busting,
 * consistent error handling, and unauthorized response detection.
 */
async function request(endpoint, options = {}) {
  let url = `${BASE_URL}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();

  if (method === 'GET' || method === 'HEAD') {
    const sep = url.includes('?') ? '&' : '?';
    url = `${url}${sep}_t=${Date.now()}`;
  }

  const headers = {
    Accept: 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    ...options.headers
  };

  const token = AuthService.getToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (options.body && typeof options.body === 'string' && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, { cache: 'no-store', ...options, headers });
  } catch (networkErr) {
    console.error(`[ApiClient] Network request failed for ${url}:`, networkErr);
    throw new Error('Unable to connect to the server. Please try again.');
  }

  let data;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch (parseErr) {
      console.error(`[ApiClient] Failed to parse JSON from ${url}:`, parseErr);
      throw new Error(`Invalid JSON response received from server (${response.status})`);
    }
  } else {
    const rawText = await response.text();
    data = { message: rawText || response.statusText };
  }

  if (!response.ok) {
    const errorMsg =
      (data && data.message) || (data && data.error) || response.statusText || 'Request failed';
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;

    // Trigger global unauthorized handler if a protected endpoint rejects the token
    const isAuthAttempt = endpoint.startsWith('/auth/login') || endpoint.startsWith('/auth/register');
    if (response.status === 401 && !isAuthAttempt && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler(err);
    }

    console.error(`[ApiClient] HTTP ${response.status} Error on ${method} ${endpoint}:`, errorMsg);
    throw err;
  }

  return data;
}

export const ApiClient = {
  BASE_URL,
  normalizeProperty,
  normalizeBooking,
  request,

  async checkHealth() {
    return await request('/health', { method: 'GET' });
  },

  async getProperties(filters = {}) {
    const params = new URLSearchParams();
    if (filters.location) params.append('location', filters.location.trim());
    if (filters.propertyType) params.append('propertyType', filters.propertyType.trim());
    if (filters.ownerId) params.append('ownerId', filters.ownerId.trim());
    if (filters.minPrice !== undefined && filters.minPrice !== '') params.append('minPrice', filters.minPrice);
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') params.append('maxPrice', filters.maxPrice);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await request(`/properties${queryString}`, { method: 'GET' });
    const rawList = Array.isArray(res.data) ? res.data : [];
    return rawList.map(normalizeProperty);
  },

  async getPropertyById(id) {
    if (!id || typeof id !== 'string') {
      throw new Error('Property ID is required');
    }
    const res = await request(`/properties/${encodeURIComponent(id.trim())}`, { method: 'GET' });
    return normalizeProperty(res.data);
  },

  async createProperty(propertyData) {
    if (!propertyData || typeof propertyData !== 'object') {
      throw new Error('Property payload is required');
    }
    const res = await request('/properties', {
      method: 'POST',
      body: JSON.stringify(propertyData)
    });
    return normalizeProperty(res.data);
  },

  async updateProperty(id, propertyData) {
    if (!id || typeof id !== 'string') {
      throw new Error('Property ID is required');
    }
    if (!propertyData || typeof propertyData !== 'object') {
      throw new Error('Property update data must be an object');
    }
    const res = await request(`/properties/${encodeURIComponent(id.trim())}`, {
      method: 'PUT',
      body: JSON.stringify(propertyData)
    });
    return normalizeProperty(res.data);
  },

  async deleteProperty(id) {
    if (!id || typeof id !== 'string') {
      throw new Error('Property ID is required');
    }
    return await request(`/properties/${encodeURIComponent(id.trim())}`, {
      method: 'DELETE'
    });
  },

  async createBooking(bookingData) {
    if (!bookingData || typeof bookingData !== 'object') {
      throw new Error('Booking payload is required');
    }

    const payload = {
      propertyId: bookingData.propertyId || bookingData.property?._id || bookingData.property?.id,
      customerId: bookingData.customerId,
      checkIn: bookingData.checkIn,
      checkOut: bookingData.checkOut,
      guests: Number(bookingData.guests || 1)
    };

    const res = await request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (!res || !res.success || !res.data) {
      throw new Error((res && res.message) || 'Failed to create booking on the server');
    }

    const normalized = normalizeBooking(res.data);
    if (!normalized || (!normalized.id && !normalized._id)) {
      throw new Error('Server response did not contain a valid booking confirmation');
    }

    return normalized;
  },

  async getBookings(filters = {}) {
    const params = new URLSearchParams();
    if (filters.customerId) params.append('customerId', filters.customerId.trim());
    if (filters.propertyId) params.append('propertyId', filters.propertyId.trim());
    if (filters.status) params.append('status', filters.status.trim());

    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await request(`/bookings${queryString}`, { method: 'GET' });
    const rawList = Array.isArray(res.data) ? res.data : [];
    return rawList.map(normalizeBooking);
  },

  async updateBookingStatus(id, status) {
    if (!id || typeof id !== 'string') {
      throw new Error('Booking ID is required');
    }
    if (!status || !['Confirmed', 'Rejected'].includes(status)) {
      throw new Error('Status can only be updated to "Confirmed" or "Rejected"');
    }
    const res = await request(`/bookings/${encodeURIComponent(id.trim())}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return normalizeBooking(res.data);
  },

  async getPricingQuote(propertyId, checkIn, checkOut, queryParams = {}) {
    if (!propertyId || typeof propertyId !== 'string') {
      throw new Error('Property ID is required');
    }
    if (!checkIn || !checkOut) {
      throw new Error('Both checkIn and checkOut dates are required');
    }

    const params = new URLSearchParams({
      checkIn: checkIn.trim(),
      checkOut: checkOut.trim()
    });

    if (queryParams && typeof queryParams === 'object') {
      if (queryParams.occupancyRate !== undefined) params.append('occupancyRate', queryParams.occupancyRate);
      if (queryParams.demandScore !== undefined) params.append('demandScore', queryParams.demandScore);
    }

    const res = await request(
      `/pricing/${encodeURIComponent(propertyId.trim())}?${params.toString()}`,
      { method: 'GET' }
    );

    return {
      ...(res.data || {}),
      isSuggestion: res.isSuggestion !== undefined ? res.isSuggestion : true,
      notice: res.notice || ''
    };
  },

  async approvePrice(propertyId, approvedPrice, quoteId = null) {
    if (!propertyId || typeof propertyId !== 'string') {
      throw new Error('Property ID is required');
    }
    const priceNum = Number(approvedPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      throw new Error('Approved price must be a positive number');
    }

    const payload = { approvedPrice: priceNum };
    if (quoteId) payload.quoteId = quoteId;

    const res = await request(`/pricing/${encodeURIComponent(propertyId.trim())}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    return res.data;
  },

  async getPricingHistory(propertyId, limit = 50) {
    if (!propertyId || typeof propertyId !== 'string') {
      throw new Error('Property ID is required');
    }

    const res = await request(
      `/pricing/${encodeURIComponent(propertyId.trim())}/history?limit=${Math.max(1, limit)}`,
      { method: 'GET' }
    );

    return Array.isArray(res.data) ? res.data : [];
  },

  async register(userData) {
    if (!userData || typeof userData !== 'object') {
      throw new Error('Registration payload is required');
    }
    return await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  async login(credentials) {
    if (!credentials || typeof credentials !== 'object') {
      throw new Error('Login credentials are required');
    }
    return await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  },

  async getMe() {
    return await request('/auth/me', { method: 'GET' });
  }
};

export default ApiClient;

