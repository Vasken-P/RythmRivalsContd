/** A tap note in one lane, scheduled in milliseconds from the start of audio. */
export class Note {
	/**
	 * @param {number} lane Zero-based lane index.
	 * @param {number} duration Duration of the note in milliseconds.
	 */

	/** @type {number} */
	tick = 0;

	/** @type {number} */
	lane = 0;

	/** @type {number} */
	duration = 0;

	/** @type {"pending" | "hit" | "missed"} */
	status = "pending";

	/**
	 * @param {number} tick Exact ms through the song a note is played
	 * @param {number} lane Lane the note spawns
	 * @param {number} [duration=0] Duration of the note in milliseconds.
	 */
	constructor(tick, lane, duration = 0) {
		if (
			!Number.isFinite(tick) ||
			tick < 0 ||
			!Number.isInteger(lane) ||
			lane < 0 ||
			!Number.isFinite(duration) ||
			duration < 0
		) {
			throw new RangeError("Note time and lane must be non-negative numbers.");
		}
		this.tick = tick;
		this.lane = lane;
		this.duration = duration;
		/** @type {"pending" | "hit" | "missed"} */
		this.status = "pending";
	}
}
