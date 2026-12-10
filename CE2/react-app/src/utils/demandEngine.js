import { OccupancyEngine } from './occupancyEngine';

/**
 * DynamicRent - Demand Engine
 * Evaluates live demand scores (0–100) and tiers (Low, Medium, High, Very High).
 */
export const DemandEngine = {
  calculateDemandScore(propertyId, bookings = []) {
    if (!propertyId) {
      return {
        score: 25,
        level: 'Low',
        occupancyRate: 0,
        confirmedCount: 0,
        badgeClass: 'demand-low',
        icon: '●',
        factors: { occupancyFactor: 0, velocityFactor: 15, availabilityFactor: 10, remainingNights: 30 }
      };
    }

    const occStats = OccupancyEngine.calculatePropertyOccupancy(
      propertyId,
      undefined,
      undefined,
      bookings
    );
    const occupancyRate = occStats.occupancyRate;

    const occupancyFactor = Math.min(50, Math.round((occupancyRate / 100) * 50));

    const confirmedCount = occStats.confirmedBookingsCount;
    let velocityFactor = 6;
    if (confirmedCount === 1) velocityFactor = 14;
    else if (confirmedCount === 2) velocityFactor = 20;
    else if (confirmedCount === 3) velocityFactor = 25;
    else if (confirmedCount >= 4) velocityFactor = Math.min(30, 25 + (confirmedCount - 3) * 2.5);

    const availableNights = occStats.availableNights || 30;
    const occupiedNights = occStats.occupiedNights || 0;
    const remainingNights = Math.max(0, availableNights - occupiedNights);

    const pressureRatio = availableNights > 0 ? occupiedNights / availableNights : 0;
    const availabilityFactor = Math.round(Math.min(20, Math.max(4, 4 + pressureRatio * 16)));

    const rawScore = occupancyFactor + velocityFactor + availabilityFactor;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    let level = 'Low';
    let badgeClass = 'demand-low';
    let icon = '●';

    if (score >= 80) {
      level = 'Very High';
      badgeClass = 'demand-very-high';
      icon = '⚡⚡';
    } else if (score >= 60) {
      level = 'High';
      badgeClass = 'demand-high';
      icon = '⚡';
    } else if (score >= 40) {
      level = 'Medium';
      badgeClass = 'demand-medium';
      icon = '▲';
    }

    return {
      score,
      level,
      occupancyRate,
      confirmedCount,
      badgeClass,
      icon,
      factors: {
        occupancyFactor,
        velocityFactor,
        availabilityFactor,
        remainingNights
      }
    };
  },

  getDemandBadgeMeta(level) {
    switch (level) {
      case 'Very High':
        return { badgeClass: 'demand-very-high', icon: '⚡⚡' };
      case 'High':
        return { badgeClass: 'demand-high', icon: '⚡' };
      case 'Medium':
        return { badgeClass: 'demand-medium', icon: '▲' };
      case 'Low':
      default:
        return { badgeClass: 'demand-low', icon: '●' };
    }
  }
};

export default DemandEngine;

