/**
 * A simple vector class that can add two vectors together.
 */
export default class Vector {
	/**
	 * @param {number} x
	 * @param {number} y
	 */
	constructor(x, y) {
		this.x = x;
		this.y = y;
	}

	/**
	 * @param {Vector} vector
	 * @param {number} [dt=1]
	 * @returns {void}
	 */
	add(vector, dt = 1) {
		this.x += vector.x * dt;
		this.y += vector.y * dt;
	}

	/**
	 * Returns the point a fraction of the way from one position to another.
	 * A progress of 0 gives the start, 1 gives the end, and 0.5 the midpoint.
	 *
	 * @param {Vector} start Position at progress 0.
	 * @param {Vector} end Position at progress 1.
	 * @param {number} progress Fraction of the way from start to end.
	 * @returns {Vector} New position between start and end.
	 */
	static lerp(start, end, progress) {
		return new Vector(
			start.x + (end.x - start.x) * progress,
			start.y + (end.y - start.y) * progress,
		);
	}
}
