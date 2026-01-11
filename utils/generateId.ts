/**
 * Generates a random alphanumeric ID.
 *
 * @returns {string} A random string ID.
 */
export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};
