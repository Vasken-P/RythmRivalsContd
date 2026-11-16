/**
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
// Returns a random magnitude in the range with a randomly chosen sign.
export const getRandomNumber = (min, max) =>
	(Math.random() * (max - min) + min) * (Math.random() < 0.5 ? -1 : 1);

/**
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export const getRandomPositiveNumber = (min, max) =>
	Math.random() * (max - min) + min;

/**
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export const getRandomNegativeNumber = (min, max) =>
	(Math.random() * (max - min) + min) * -1;

/**
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export const getRandomPositiveInteger = (min, max) =>
	Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * @template T
 * @param {readonly T[]} list
 * @returns {T}
 */
export const pickRandomElement = (list) => {
	// Empty lists are programming errors, so fail instead of returning undefined.
	const item = list[getRandomPositiveInteger(0, list.length - 1)];
	if (item === undefined) {
		throw new Error("Cannot pick from an empty list.");
	}
	return item;
};
