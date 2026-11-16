import { getRandomNumber } from "./Random.js";

/**
 * Offsets the whole frame by a decaying random amount for impact feedback.
 */
export default class ScreenShake {
	duration = 0;
	remaining = 0;
	magnitude = 0;
	x = 0;
	y = 0;

	/**
	 * Starts a shake, keeping whichever of the current and new shake is stronger.
	 *
	 * @param {number} duration Seconds the shake lasts.
	 * @param {number} magnitude Starting offset in pixels.
	 * @returns {void}
	 */
	start(duration, magnitude) {
		if (magnitude < this.magnitude && this.remaining > 0) {
			return;
		}

		this.duration = duration;
		this.remaining = duration;
		this.magnitude = magnitude;
	}

	/**
	 * Picks this frame's offset, shrinking it as the shake runs out.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.remaining = Math.max(0, this.remaining - dt);

		if (this.remaining === 0) {
			this.magnitude = 0;
			this.x = 0;
			this.y = 0;
			return;
		}

		// Whole pixels keep the pixel art crisp.
		const strength = this.magnitude * (this.remaining / this.duration);
		this.x = Math.round(getRandomNumber(0, strength));
		this.y = Math.round(getRandomNumber(0, strength));
	}

	/**
	 * Moves the canvas origin by the current shake offset.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	apply(context) {
		context.translate(this.x, this.y);
	}
}
