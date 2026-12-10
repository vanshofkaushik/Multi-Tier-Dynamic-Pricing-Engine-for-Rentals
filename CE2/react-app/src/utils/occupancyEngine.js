/**
 * DynamicRent - Occupancy Engine
 * Computes property and portfolio occupancy metrics from confirmed bookings.
 */

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const OccupancyEngine = {
  MONTH_NAMES,

  getPropertyConfirmedBookings(propertyId, bookings = []) {
    if (!propertyId || !Array.isArray(bookings)) return [];
    const pIdStr = String(propertyId).trim();
    return bookings.filter((b) => {
      if (!b) return false;
      const bPropId =
        b.propertyId && typeof b.propertyId === 'object'
          ? String(b.propertyId._id || b.propertyId.id || '').trim()
          : String(b.propertyId || '').trim();
      return bPropId === pIdStr && (b.status || '').toLowerCase() === 'confirmed';
    });
  },

  calculatePropertyOccupancy(propertyId, targetMonth, targetYear, bookings = []) {
    const now = new Date();
    const month =
      typeof targetMonth === 'number' && targetMonth >= 0 && targetMonth <= 11
        ? targetMonth
        : now.getMonth();
    const year =
      typeof targetYear === 'number' && targetYear > 2000 ? targetYear : now.getFullYear();

    const availableNights = new Date(year, month + 1, 0).getDate();
    const confirmedBookings = this.getPropertyConfirmedBookings(propertyId, bookings);
    const occupiedDatesSet = new Set();

    confirmedBookings.forEach((booking) => {
      if (!booking.checkIn || !booking.checkOut) return;

      const rawIn = String(booking.checkIn).split('T')[0];
      const rawOut = String(booking.checkOut).split('T')[0];
      const checkInParts = rawIn.split('-').map(Number);
      const checkOutParts = rawOut.split('-').map(Number);

      if (
        checkInParts.length !== 3 ||
        checkOutParts.length !== 3 ||
        checkInParts.some(Number.isNaN) ||
        checkOutParts.some(Number.isNaN)
      ) {
        return;
      }

      const checkInDate = new Date(checkInParts[0], checkInParts[1] - 1, checkInParts[2]);
      const checkOutDate = new Date(checkOutParts[0], checkOutParts[1] - 1, checkOutParts[2]);

      const current = new Date(checkInDate);
      while (current < checkOutDate) {
        if (current.getFullYear() === year && current.getMonth() === month) {
          const dateKey = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
          occupiedDatesSet.add(dateKey);
        }
        current.setDate(current.getDate() + 1);
      }
    });

    const occupiedNights = occupiedDatesSet.size;
    const rawRate = availableNights > 0 ? (occupiedNights / availableNights) * 100 : 0;
    const occupancyRate = Math.min(100, Math.round(rawRate * 10) / 10);

    return {
      propertyId,
      occupiedNights,
      availableNights,
      occupancyRate,
      confirmedBookingsCount: confirmedBookings.length,
      monthName: MONTH_NAMES[month],
      year
    };
  },

  calculateOverallOwnerOccupancy(
    ownerProperties = [],
    bookings = [],
    targetMonth,
    targetYear
  ) {
    const now = new Date();
    const month =
      typeof targetMonth === 'number' && targetMonth >= 0 && targetMonth <= 11
        ? targetMonth
        : now.getMonth();
    const year =
      typeof targetYear === 'number' && targetYear > 2000 ? targetYear : now.getFullYear();

    if (!Array.isArray(ownerProperties) || ownerProperties.length === 0) {
      return {
        totalOccupiedNights: 0,
        totalAvailableNights: 0,
        overallOccupancyRate: 0,
        propertyCount: 0,
        monthName: MONTH_NAMES[month],
        year
      };
    }

    let totalOccupiedNights = 0;
    let totalAvailableNights = 0;

    ownerProperties.forEach((prop) => {
      const pId = prop._id || prop.id;
      const stats = this.calculatePropertyOccupancy(pId, month, year, bookings);
      totalOccupiedNights += stats.occupiedNights;
      totalAvailableNights += stats.availableNights;
    });

    const rawRate =
      totalAvailableNights > 0 ? (totalOccupiedNights / totalAvailableNights) * 100 : 0;
    const overallOccupancyRate = Math.min(100, Math.round(rawRate * 10) / 10);

    return {
      totalOccupiedNights,
      totalAvailableNights,
      overallOccupancyRate,
      propertyCount: ownerProperties.length,
      monthName: MONTH_NAMES[month],
      year
    };
  }
};

export default OccupancyEngine;

