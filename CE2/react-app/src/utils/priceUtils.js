/**
 * DynamicRent - Price & Asset Utilities
 * Currency formatting in Indian Rupees (INR) and fallback property imagery.
 */

export const PROPERTY_IMAGE_FALLBACK =
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1000&q=80';

/**
 * Format a numeric value in Indian Rupees (e.g., ₹4,500)
 * @param {number} amount
 * @returns {string}
 */
export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Format signed price difference in INR (e.g., +₹500 or -₹250)
 * @param {number} diff
 * @returns {string}
 */
export function formatSignedINR(diff) {
  const num = Number(diff || 0);
  const sign = num >= 0 ? '+' : '-';
  return `${sign}₹${Math.abs(num).toLocaleString('en-IN')}`;
}

