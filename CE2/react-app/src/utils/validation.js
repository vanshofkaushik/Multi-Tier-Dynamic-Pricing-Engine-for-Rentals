import { DateUtils } from './dateUtils';

/**
 * DynamicRent - Validation Helpers
 */
export const ValidationUtils = {
  isNonEmpty(value) {
    return typeof value === 'string' && value.trim().length > 0;
  },

  isValidEmail(email) {
    if (!email) return false;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email.trim());
  },

  isValidPassword(password) {
    return typeof password === 'string' && password.length >= 6;
  },

  /**
   * Validate complete booking submission data
   * @param {Object} data { property, customer, checkIn, checkOut, guests, existingBookings }
   * @returns {{ valid: boolean, error?: string }}
   */
  validateBooking(data) {
    const { property, customer, checkIn, checkOut, guests, existingBookings = [] } = data;

    if (!customer || (!customer.id && !customer._id)) {
      return { valid: false, error: 'Please log in as a customer to book.' };
    }

    if (!property) {
      return { valid: false, error: 'Property not found.' };
    }
    if (property.status === 'unavailable') {
      return { valid: false, error: 'This property is currently unavailable.' };
    }

    if (!checkIn) {
      return { valid: false, error: 'Please select a check-in date.' };
    }
    if (!checkOut) {
      return { valid: false, error: 'Please select a check-out date.' };
    }

    if (DateUtils.isPastDate(checkIn)) {
      return { valid: false, error: 'Check-in date cannot be in the past.' };
    }

    if (checkOut <= checkIn) {
      return { valid: false, error: 'Check-out date must be after check-in date.' };
    }

    const numGuests = parseInt(guests, 10);
    if (Number.isNaN(numGuests) || numGuests < 1) {
      return { valid: false, error: 'At least 1 guest is required.' };
    }
    const maxGuests = property.guests || (property.bedrooms ? Math.max(2, property.bedrooms * 2) : 4);
    if (numGuests > maxGuests) {
      return { valid: false, error: `Maximum ${maxGuests} guests allowed for this property.` };
    }

    const propId = String(property.id || property._id || '');
    const isDuplicate = existingBookings.some((b) => {
      const bPropId = b.propertyId && typeof b.propertyId === 'object'
        ? String(b.propertyId.id || b.propertyId._id || '')
        : String(b.propertyId || '');
      const bIn = String(b.checkIn || '').split('T')[0];
      const bOut = String(b.checkOut || '').split('T')[0];
      const status = String(b.status || '').toLowerCase();
      return (
        bPropId === propId &&
        bIn === checkIn &&
        bOut === checkOut &&
        status !== 'cancelled' &&
        status !== 'rejected'
      );
    });

    if (isDuplicate) {
      return { valid: false, error: 'This booking request has already been submitted.' };
    }

    return { valid: true };
  }
};

export default ValidationUtils;

