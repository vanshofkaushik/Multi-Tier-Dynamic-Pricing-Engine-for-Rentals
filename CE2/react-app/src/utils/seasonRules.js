/**
 * DynamicRent - Season & Calendar Rules
 */

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

export const SeasonRules = {
  MONTH_NAMES,
  DAY_NAMES,

  parseDate(dateInput) {
    if (!dateInput) return new Date();
    if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) return dateInput;

    if (typeof dateInput === 'string') {
      const raw = dateInput.split('T')[0];
      const parts = raw.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }
      const d = new Date(dateInput);
      if (!Number.isNaN(d.getTime())) return d;
    }
    return new Date();
  },

  getSeasonAdjustment(dateInput) {
    const d = this.parseDate(dateInput);
    const month = d.getMonth();
    const monthName = MONTH_NAMES[month];

    let season = 'Normal Season';
    let adjustment = 0.0;
    let description = 'Monsoon & standard booking window (0%).';

    if (month === 11) {
      season = 'Peak Season';
      adjustment = 0.15;
      description = 'December year-end holiday surge (+15%).';
    } else if (month === 3 || month === 4) {
      season = 'High Summer';
      adjustment = 0.1;
      description = 'Summer vacation travel window (+10%).';
    } else if (month === 9 || month === 10) {
      season = 'Festive Season';
      adjustment = 0.05;
      description = 'Diwali & autumn festival travel season (+5%).';
    } else if (month >= 5 && month <= 8) {
      season = 'Normal Season';
      adjustment = 0.0;
      description = 'Monsoon & standard booking window (0%).';
    } else {
      season = 'Low Season';
      adjustment = -0.05;
      description = 'Post-holiday off-peak window (-5%).';
    }

    return {
      season,
      adjustment,
      percentage: Math.round(adjustment * 100),
      monthName,
      description
    };
  },

  getDayAdjustment(dateInput) {
    const d = this.parseDate(dateInput);
    const dayIndex = d.getDay();
    const dayName = DAY_NAMES[dayIndex];

    let adjustment = 0.0;
    let isWeekend = false;
    let description = 'Midweek standard rate (0%).';

    if (dayIndex === 6) {
      adjustment = 0.1;
      isWeekend = true;
      description = 'Peak Saturday weekend getaway premium (+10%).';
    } else if (dayIndex === 5) {
      adjustment = 0.05;
      isWeekend = true;
      description = 'Friday weekend starter premium (+5%).';
    } else if (dayIndex === 0) {
      adjustment = 0.05;
      isWeekend = true;
      description = 'Sunday weekend stay premium (+5%).';
    }

    return {
      dayName,
      dayIndex,
      isWeekend,
      adjustment,
      percentage: Math.round(adjustment * 100),
      description
    };
  }
};

export default SeasonRules;

