import { OccupancyEngine } from './occupancyEngine';
import { DemandEngine } from './demandEngine';

/**
 * DynamicRent - Analytics Calculation Engine
 * Transforms live API properties, bookings, and pricing history into metrics,
 * KPI benchmarks, property performance tiers, timelines, and insights.
 */
export const AnalyticsEngine = {
  filterBookingsByDateRange(bookings, dateRange) {
    if (!Array.isArray(bookings)) return [];
    if (dateRange === 'allTime') return bookings;

    const now = Date.now();
    let cutoffTimestamp = 0;

    if (dateRange === '7d') {
      cutoffTimestamp = now - 7 * 24 * 60 * 60 * 1000;
    } else if (dateRange === '30d') {
      cutoffTimestamp = now - 30 * 24 * 60 * 60 * 1000;
    } else if (dateRange === '90d') {
      cutoffTimestamp = now - 90 * 24 * 60 * 60 * 1000;
    } else if (dateRange === 'thisYear') {
      cutoffTimestamp = new Date(new Date().getFullYear(), 0, 1).getTime();
    }

    return bookings.filter((b) => {
      let bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (!bTime && b.checkIn) {
        bTime = new Date(b.checkIn).getTime();
      }
      return bTime >= cutoffTimestamp;
    });
  },

  calculateRevenue(bookings) {
    if (!Array.isArray(bookings)) return 0;
    const confirmed = bookings.filter((b) => (b.status || '').toLowerCase() === 'confirmed');
    return confirmed.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  },

  calculateBookingStats(bookings) {
    if (!Array.isArray(bookings)) return { total: 0, confirmed: 0, pending: 0, rejected: 0 };

    let confirmed = 0;
    let pending = 0;
    let rejected = 0;

    bookings.forEach((b) => {
      const st = (b.status || 'pending').toLowerCase();
      if (st === 'confirmed') confirmed++;
      else if (st === 'rejected') rejected++;
      else pending++;
    });

    return {
      total: bookings.length,
      confirmed,
      pending,
      rejected
    };
  },

  calculateAverageBookingValue(totalRevenue, confirmedCount) {
    if (!confirmedCount || confirmedCount <= 0 || !totalRevenue || totalRevenue <= 0) {
      return 0;
    }
    return Math.round(totalRevenue / confirmedCount);
  },

  calculatePropertyPerformance(properties, bookings) {
    if (!Array.isArray(properties)) return [];

    return properties.map((prop) => {
      const propId = String(prop.id || prop._id || '');
      const propBookings = bookings.filter((b) => String(b.propertyId || '') === propId);
      const confirmedBookings = propBookings.filter(
        (b) => (b.status || '').toLowerCase() === 'confirmed'
      );
      const revenue = confirmedBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

      const occStats = OccupancyEngine.calculatePropertyOccupancy(
        propId,
        undefined,
        undefined,
        bookings
      );

      const demandStats = DemandEngine.calculateDemandScore(propId, bookings);

      const currentPrice = prop.currentPrice || prop.pricePerNight || 0;
      const basePrice = prop.basePrice || prop.pricePerNight || currentPrice;

      let performanceTier = 'Needs Attention';
      let performanceBadgeClass = 'badge-danger';

      if (occStats.occupancyRate >= 75) {
        performanceTier = 'Excellent';
        performanceBadgeClass = 'badge-success';
      } else if (occStats.occupancyRate >= 55) {
        performanceTier = 'Good';
        performanceBadgeClass = 'badge-primary';
      } else if (occStats.occupancyRate >= 35) {
        performanceTier = 'Average';
        performanceBadgeClass = 'badge-warning';
      }

      return {
        id: propId,
        name: prop.name || prop.title || 'Property',
        location: prop.location,
        area: prop.area,
        bookingsCount: propBookings.length,
        confirmedCount: confirmedBookings.length,
        revenue,
        occupancy: occStats.occupancyRate,
        currentPrice,
        basePrice,
        demandLevel: demandStats.level,
        demandScore: demandStats.score,
        demandBadgeClass: demandStats.badgeClass,
        performanceTier,
        performanceBadgeClass
      };
    });
  },

  getTopAndLowPerformingProperties(performanceList) {
    if (!Array.isArray(performanceList) || performanceList.length === 0) {
      return { topEarner: null, lowOccupancy: null };
    }

    const sortedByRevenue = [...performanceList].sort((a, b) => b.revenue - a.revenue);
    const sortedByOcc = [...performanceList].sort((a, b) => a.occupancy - b.occupancy);

    return {
      topEarner: sortedByRevenue[0] || null,
      lowOccupancy: sortedByOcc[0] || null
    };
  },

  calculatePriceStats(properties, allHistory = []) {
    if (!Array.isArray(properties)) return [];

    return properties.map((prop) => {
      const propId = String(prop.id || prop._id || '');
      const propHistory = allHistory.filter((h) => {
        const hPropId =
          h.propertyId && typeof h.propertyId === 'object'
            ? String(h.propertyId.id || h.propertyId._id || '')
            : String(h.propertyId || '');
        return hPropId === propId;
      });

      const basePrice = prop.basePrice || prop.pricePerNight || 4000;
      const currentPrice = prop.currentPrice || prop.pricePerNight || basePrice;

      let highestPrice = currentPrice;
      let lowestPrice = currentPrice;

      if (propHistory.length > 0) {
        const prices = [
          basePrice,
          currentPrice,
          ...propHistory.map((h) => h.calculatedPrice || h.newPrice || 0),
          ...propHistory.map((h) => h.oldPrice || h.basePrice || 0)
        ].filter((p) => typeof p === 'number' && p > 0);
        if (prices.length > 0) {
          highestPrice = Math.max(...prices);
          lowestPrice = Math.min(...prices);
        }
      }

      return {
        id: propId,
        name: prop.name || prop.title || 'Property',
        basePrice,
        currentPrice,
        changeCount: propHistory.length,
        highestPrice,
        lowestPrice,
        historyRecords: propHistory
      };
    });
  },

  buildRevenueTimeline(bookings, dateRange) {
    const confirmed = (bookings || []).filter((b) => (b.status || '').toLowerCase() === 'confirmed');
    const dayMap = {};

    const daysToLook =
      dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : dateRange === '90d' ? 90 : 30;
    const now = new Date();

    for (let i = daysToLook - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
      dayMap[key] = 0;
    }

    confirmed.forEach((b) => {
      const d = b.createdAt ? new Date(b.createdAt) : b.checkIn ? new Date(b.checkIn) : new Date();
      const key = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
      if (dayMap[key] !== undefined) {
        dayMap[key] += b.totalPrice || 0;
      }
    });

    return Object.entries(dayMap).map(([label, revenue]) => ({ label, revenue }));
  },

  buildPriceTimeline(propertyId, properties = [], allHistory = []) {
    let filteredHistory = allHistory;
    let defaultBase = 4500;

    if (propertyId && propertyId !== 'all') {
      filteredHistory = allHistory.filter((h) => {
        const hPropId =
          h.propertyId && typeof h.propertyId === 'object'
            ? String(h.propertyId.id || h.propertyId._id || '')
            : String(h.propertyId || '');
        return hPropId === propertyId;
      });
      const prop = properties.find((p) => String(p.id || p._id) === propertyId);
      if (prop) defaultBase = prop.basePrice || prop.pricePerNight || 4500;
    }

    if (filteredHistory.length === 0) {
      return [
        { dateStr: 'Initial Base', price: defaultBase },
        { dateStr: 'Current Rate', price: defaultBase }
      ];
    }

    const sorted = [...filteredHistory].sort((a, b) => {
      const aTime = new Date(a.createdAt || a.changedAt || 0).getTime();
      const bTime = new Date(b.createdAt || b.changedAt || 0).getTime();
      return aTime - bTime;
    });

    const timeline = [];
    const first = sorted[0];
    timeline.push({
      dateStr: 'Base Anchor',
      price: first.basePrice || first.oldPrice || defaultBase
    });

    sorted.forEach((h) => {
      const d = h.createdAt
        ? new Date(h.createdAt)
        : h.changedAt
          ? new Date(h.changedAt)
          : new Date();
      const label = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
      timeline.push({
        dateStr: label,
        price: h.calculatedPrice || h.newPrice || defaultBase
      });
    });

    return timeline;
  },

  generateInsights(summary) {
    const insights = [];

    if (summary.topEarner && summary.topEarner.revenue > 0) {
      insights.push({
        id: 'top-earner',
        boldPrefix: summary.topEarner.name,
        text: `is your top performer, generating ₹${summary.topEarner.revenue.toLocaleString('en-IN')} in confirmed revenue with ${summary.topEarner.occupancy}% occupancy.`
      });
    }

    if (summary.lowOccupancy && summary.lowOccupancy.occupancy < 35) {
      insights.push({
        id: 'low-occ',
        boldPrefix: summary.lowOccupancy.name,
        text: `has lower occupancy (${summary.lowOccupancy.occupancy}%) with ${summary.lowOccupancy.demandLevel} demand. Consider tuning rates via the Dynamic Pricing Engine.`
      });
    }

    if (summary.averageBookingValue > 0) {
      insights.push({
        id: 'avg-booking',
        prefix: 'Portfolio Average Booking Value is ',
        boldMid: `₹${summary.averageBookingValue.toLocaleString('en-IN')}`,
        text: ` across ${summary.bookingStats.confirmed} confirmed stays.`
      });
    }

    if (summary.priceStats && summary.priceStats.some((p) => p.changeCount > 0)) {
      const tunedProps = summary.priceStats.filter((p) => p.changeCount > 0).length;
      insights.push({
        id: 'rate-opt',
        prefix: 'You have active rate optimizations applied across ',
        boldMid: `${tunedProps} listings`,
        text: ', keeping rates aligned with current market demand.'
      });
    }

    if (insights.length === 0) {
      insights.push({
        id: 'empty',
        text: 'Analytics and algorithmic insights will deepen as more customers book your listings.'
      });
    }

    return insights;
  }
};

export default AnalyticsEngine;

