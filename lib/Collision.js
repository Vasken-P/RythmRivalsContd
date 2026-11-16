/**
 * Returns whether two axis-aligned rectangles overlap. Rectangles that only
 * touch at an edge do not overlap, so something standing flush against a wall
 * is not inside it.
 *
 * @param {CollisionRectangle} first First rectangle.
 * @param {CollisionRectangle} second Second rectangle.
 * @returns {boolean} Whether the rectangles share any area.
 */
export function isAABBCollision(first, second) {
	return (
		first.x < second.x + second.width &&
		first.x + first.width > second.x &&
		first.y < second.y + second.height &&
		first.y + first.height > second.y
	);
}

/**
 * Returns how far two rectangles overlap on each axis. A value of zero or
 * less on an axis means the rectangles are apart (or only touching) there.
 *
 * @param {CollisionRectangle} first First rectangle.
 * @param {CollisionRectangle} second Second rectangle.
 * @returns {{ x: number; y: number }} Overlap width and height in pixels.
 */
export function getOverlap(first, second) {
	return {
		x:
			Math.min(first.x + first.width, second.x + second.width) -
			Math.max(first.x, second.x),
		y:
			Math.min(first.y + first.height, second.y + second.height) -
			Math.max(first.y, second.y),
	};
}

/**
 * Returns the shortest gap between two rectangles, measured along whichever
 * axis separates them more. Overlapping or touching rectangles have no gap.
 *
 * @param {CollisionRectangle} first First rectangle.
 * @param {CollisionRectangle} second Second rectangle.
 * @returns {number} Pixel gap between the rectangles, or 0.
 */
export function getGap(first, second) {
	const horizontalGap = Math.max(
		first.x - (second.x + second.width),
		second.x - (first.x + first.width),
		0,
	);
	const verticalGap = Math.max(
		first.y - (second.y + second.height),
		second.y - (first.y + first.height),
		0,
	);

	return Math.max(horizontalGap, verticalGap);
}

/**
 * Returns whether one rectangle fits completely inside another. The
 * tolerance lets the inner rectangle poke out by that many pixels per side.
 *
 * @param {CollisionRectangle} inner Rectangle that should fit.
 * @param {CollisionRectangle} outer Rectangle it should fit inside.
 * @param {number} [tolerance=0] Pixels the inner rectangle may poke out.
 * @returns {boolean} Whether the inner rectangle is inside the outer one.
 */
export function isInside(inner, outer, tolerance = 0) {
	return (
		inner.x >= outer.x - tolerance &&
		inner.y >= outer.y - tolerance &&
		inner.x + inner.width <= outer.x + outer.width + tolerance &&
		inner.y + inner.height <= outer.y + outer.height + tolerance
	);
}

/**
 * Returns whether a circle reaches any part of a rectangle. It finds the
 * point of the rectangle closest to the circle's centre and checks whether
 * that point lies within the radius.
 *
 * @param {{ readonly x: number; readonly y: number }} center Circle centre.
 * @param {number} radius Circle radius in pixels.
 * @param {CollisionRectangle} rectangle Rectangle to test.
 * @returns {boolean} Whether the circle touches the rectangle.
 */
export function isCircleTouchingRectangle(center, radius, rectangle) {
	const closestX = Math.max(
		rectangle.x,
		Math.min(center.x, rectangle.x + rectangle.width),
	);
	const closestY = Math.max(
		rectangle.y,
		Math.min(center.y, rectangle.y + rectangle.height),
	);

	return Math.hypot(center.x - closestX, center.y - closestY) <= radius;
}
