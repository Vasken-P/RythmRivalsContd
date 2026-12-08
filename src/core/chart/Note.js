/** A note in one lane, scheduled in milliseconds from the start of audio. */
export class Note {
	/** @type {number} Original chart tick, or the scheduled time for demo notes. */
	tick;

	/** @type {number} Zero-based lane index. */
	lane;

	/** @type {number} Scheduled song time in milliseconds. */
	strumTime;

	/** @type {number} Duration in milliseconds. */
	duration;

	/** @type {"pending" | "holding" | "hit" | "missed"} */
	status = "pending";

	/** @type {boolean} Whether Shift is required for a bonus. */
	octave;

	/** @type {boolean} Whether this note is a penalty-free bonus. */
	optional = false;

	/**
	 * @param {number} lane Zero-based lane index.
	 * @param {number} strumTime Scheduled song time in milliseconds.
	 * @param {number} [duration=0] Hold duration in milliseconds.
	 * @param {number} [tick=strumTime] Original chart tick.
	 * @param {boolean} [octave=false] Whether the note requires Shift.
	 */
	constructor(lane, strumTime, duration = 0, tick = strumTime, octave = false) {
		if (
			!Number.isInteger(lane) ||
			lane < 0 ||
			!Number.isFinite(strumTime) ||
			strumTime < 0 ||
			!Number.isFinite(duration) ||
			duration < 0 ||
			!Number.isFinite(tick) ||
			tick < 0
		) {
			throw new RangeError(
				"Note lane, time, duration, and tick must be non-negative numbers.",
			);
		}
		this.tick = tick;
		this.lane = lane;
		this.strumTime = strumTime;
		this.duration = duration;
		this.octave = octave;
	}
}
