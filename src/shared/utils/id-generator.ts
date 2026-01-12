/**
 * Generates a random alphanumeric ID.
 * Pure function, no side effects.
 * 
 * @returns {string} A random string ID (e.g. "x9js2k1").
 */
export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};
