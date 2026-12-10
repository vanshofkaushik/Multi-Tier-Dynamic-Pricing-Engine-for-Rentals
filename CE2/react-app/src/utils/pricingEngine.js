import { OccupancyEngine } from './occupancyEngine';
import { DemandEngine } from './demandEngine';
import { SeasonRules } from './seasonRules';
import { DateUtils } from './dateUtils';

/**
 * DynamicRent - Core Dynamic Pricing Engine (for Dashboard & Analytics estimation)
 */
export const PricingEngine = {
  getOccupancyAdjustment(occupancyRate) {
    const occ = typeof occupancyRate === 'number' ? occupancyRate : 0;
    if (occ < 30) return -0.1;
    if (occ < 60) return 0.0;
    if (occ < 80) return 0.1;
    if (occ < 90) return 0.2;
    return 0.3;
  },

  getDemandAdjustment(demandScore) {
    const score = typeof demandScore === 'number' ? demandScore : 0;
    if (score < 40) return -0.05;
    if (score < 60) return 0.0;
    if (score < 80) return 0.1;
    return 0.2;
  },

  getAmenityAdjustment(property) {
    if (!property || !Array.isArray(property.amenities)) return 0.0;
    const amenities = property.amenities.map((a) => (a || '').toLowerCase());
    let cumulative = 0.0;

    if (amenities.some((a) => a.includes('pool') || a.includes('swimming'))) cumulative += 0.05;
    if (amenities.some((a) => a.includes('air conditioning') || a.includes('ac'))) cumulative += 0.03;
    if (amenities.some((a) => a.includes('gym'))) cumulative += 0.03;
    if (amenities.some((a) => a.includes('lake') || a.includes('beach'))) cumulative += 0.04;
    if (amenities.some((a) => a.includes('lawn') || a.includes('garden') || a.includes('power backup'))) cumulative += 0.02;
    if (amenities.some((a) => a.includes('balcony') || a.includes('patio'))) cumulative += 0.02;
    if (amenities.some((a) => a.includes('tub') || a.includes('jacuzzi'))) cumulative += 0.05;

    return Math.min(0.15, Math.round(cumulative * 100) / 100);
  },

  calculateDynamicPrice(property, targetDate, bookings = []) {
    if (!property || typeof property !== 'object') return null;

    const propertyId = property._id || property.id || '';
    const basePrice = property.basePrice || property.pricePerNight || property.currentPrice || 4000;
    const currentPrice = property.currentPrice || property.pricePerNight || basePrice;
    const minPrice = property.minPrice || Math.round(basePrice * 0.65);
    const maxPrice = property.maxPrice || Math.round(basePrice * 1.65);

    const dateObj = SeasonRules.parseDate(targetDate);
    const targetMonth = dateObj.getMonth();
    const targetYear = dateObj.getFullYear();

    const occStats = OccupancyEngine.calculatePropertyOccupancy(
      propertyId,
      targetMonth,
      targetYear,
      bookings
    );
    const occAdj = this.getOccupancyAdjustment(occStats.occupancyRate);

    const demandStats = DemandEngine.calculateDemandScore(propertyId, bookings);
    const demAdj = this.getDemandAdjustment(demandStats.score);

    const seasonInfo = SeasonRules.getSeasonAdjustment(dateObj);
    const seasonAdj = seasonInfo.adjustment;

    const dayInfo = SeasonRules.getDayAdjustment(dateObj);
    const dayAdj = dayInfo.adjustment;

    const amenityAdj = this.getAmenityAdjustment(property);

    const rawCalculatedPrice =
      basePrice * (1 + occAdj) * (1 + demAdj) * (1 + seasonAdj) * (1 + dayAdj) * (1 + amenityAdj);

    let isClampedMin = false;
    let isClampedMax = false;
    let clampedPrice = rawCalculatedPrice;

    if (rawCalculatedPrice < minPrice) {
      clampedPrice = minPrice;
      isClampedMin = true;
    } else if (rawCalculatedPrice > maxPrice) {
      clampedPrice = maxPrice;
      isClampedMax = true;
    }

    const recommendedPrice = Math.round(clampedPrice / 50) * 50;
    const priceChange = recommendedPrice - currentPrice;
    const rawChangePct = currentPrice > 0 ? (priceChange / currentPrice) * 100 : 0;
    const priceChangePercent = Math.round(rawChangePct * 10) / 10;

    return {
      propertyId,
      propertyName: property.name || property.title,
      propertyLocation: property.location,
      basePrice,
      currentPrice,
      minPrice,
      maxPrice,
      targetDate: DateUtils.getTodayDateString(),
      occupancy: occStats.occupancyRate,
      occupancyAdjustment: occAdj,
      demandScore: demandStats.score,
      demandLevel: demandStats.level,
      demandAdjustment: demAdj,
      seasonName: seasonInfo.season,
      seasonAdjustment: seasonAdj,
      dayName: dayInfo.dayName,
      dayAdjustment: dayAdj,
      amenityAdjustment: amenityAdj,
      recommendedPrice,
      priceChange,
      priceChangePercent,
      isClampedMin,
      isClampedMax
    };
  }
};

export default PricingEngine;

