/**
 * Check whether a value is a non-null, non-array plain object.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Validate a string input and enforce length bounds.
 * Returns null if the value is not a string or falls outside the length bounds.
 * @param {unknown} value
 * @param {{ minLength?: number, maxLength: number, trim?: boolean }} options
 * @returns {string | null}
 */
export function readBoundedString(
  value,
  { minLength = 1, maxLength, trim = true }
) {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = trim ? value.trim() : value;
  if (normalized.length < minLength || normalized.length > maxLength) {
    return null;
  }
  return normalized;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate and normalize an email address string.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeEmail(value) {
  const normalized = readBoundedString(value, { minLength: 3, maxLength: 254 });
  if (!normalized) {
    return null;
  }
  const lowercased = normalized.toLowerCase();
  return EMAIL_REGEX.test(lowercased) ? lowercased : null;
}
