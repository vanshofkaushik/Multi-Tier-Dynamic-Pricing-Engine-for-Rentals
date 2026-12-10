/**
 * DynamicRent - Date Utilities
 * Date formatting, validation, range comparison, and night span calculations.
 */

export const DateUtils = {
  /**
   * Get today's date formatted as YYYY-MM-DD in local timezone
   * @returns {string}
   */
  getTodayDateString() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  /**
   * Get tomorrow's date formatted as YYYY-MM-DD
   * @param {string} [fromDateStr] Base date string, defaults to today
   * @returns {string}
   */
  getTomorrowDateString(fromDateStr) {
    let base;
    if (fromDateStr && typeof fromDateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fromDateStr)) {
      const [y, m, d] = fromDateStr.split('-').map(Number);
      base = new Date(y, m - 1, d);
    } else {
      base = fromDateStr ? new Date(fromDateStr) : new Date();
    }
    base.setDate(base.getDate() + 1);
    const year = base.getFullYear();
    const month = String(base.getMonth() + 1).padStart(2, '0');
    const day = String(base.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  /**
   * Get date string offset by N days from today as YYYY-MM-DD
   * @param {number} daysOffset
   * @returns {string}
   */
  getOffsetDateString(daysOffset = 0) {
    const today = new Date();
    const target = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysOffset);
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  /**
   * Calculate positive whole number of nights between check-in and check-out
   * @param {string} checkInStr
   * @param {string} checkOutStr
   * @returns {number}
   */
  calculateNights(checkInStr, checkOutStr) {
    if (!checkInStr || !checkOutStr) return 0;
    const rawIn = String(checkInStr).split('T')[0];
    const rawOut = String(checkOutStr).split('T')[0];

    const parseYMD = (str) => {
      const parts = str.split('-').map(Number);
      if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
        return Date.UTC(parts[0], parts[1] - 1, parts[2]);
      }
      const d = new Date(str);
      return Number.isNaN(d.getTime())
        ? NaN
        : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    };

    const utc1 = parseYMD(rawIn);
    const utc2 = parseYMD(rawOut);
    if (Number.isNaN(utc1) || Number.isNaN(utc2)) return 0;

    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    const diffDays = Math.floor((utc2 - utc1) / MS_PER_DAY);
    return diffDays > 0 ? diffDays : 0;
  },

  /**
   * Format ISO or YYYY-MM-DD date string to readable format e.g. "25 Aug 2026"
   * @param {string|Date} dateStr
   * @returns {string}
   */
  formatDate(dateStr) {
    if (!dateStr) return '--';
    try {
      const raw = typeof dateStr === 'string' ? dateStr.split('T')[0] : '';
      if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        const parts = raw.split('-');
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const d = new Date(year, month, day);
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      }
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return String(dateStr);
    }
  },

  /**
   * Check if a given date string is in the past (before today)
   * @param {string} dateStr YYYY-MM-DD
   * @returns {boolean}
   */
  isPastDate(dateStr) {
    if (!dateStr) return false;
    const todayStr = this.getTodayDateString();
    return String(dateStr).split('T')[0] < todayStr;
  },

  /**
   * Validate if check-in and check-out form a valid chronological booking window
   * @param {string} checkInStr
   * @param {string} checkOutStr
   * @returns {{ valid: boolean, error?: string }}
   */
  isValidDateRange(checkInStr, checkOutStr) {
    if (!checkInStr) {
      return { valid: false, error: 'Please select a check-in date.' };
    }
    if (!checkOutStr) {
      return { valid: false, error: 'Please select a check-out date.' };
    }
    if (this.isPastDate(checkInStr)) {
      return { valid: false, error: 'Check-in date cannot be in the past.' };
    }
    if (checkOutStr <= checkInStr) {
      return { valid: false, error: 'Check-out date must be after check-in date.' };
    }
    return { valid: true };
  }
};

export default DateUtils;

