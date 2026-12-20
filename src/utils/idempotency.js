export const IDEMPOTENCY_STORAGE_KEY = 'pending_order_idempotency_key';

/**
 * Generates a new UUID v4 using the Web Crypto API.
 */
export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback UUID v4 generator for non-secure contexts
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Reads the persisted idempotency key from sessionStorage or creates a new one.
 */
export function getOrCreateIdempotencyKey() {
  try {
    const existing = sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const freshKey = generateIdempotencyKey();
    sessionStorage.setItem(IDEMPOTENCY_STORAGE_KEY, freshKey);
    return freshKey;
  } catch {
    return generateIdempotencyKey();
  }
}

/**
 * Replaces the persisted idempotency key in sessionStorage with a fresh UUID.
 */
export function rotateIdempotencyKey() {
  const freshKey = generateIdempotencyKey();
  try {
    sessionStorage.setItem(IDEMPOTENCY_STORAGE_KEY, freshKey);
  } catch {
    // Ignore storage errors in restricted environments
  }
  return freshKey;
}
