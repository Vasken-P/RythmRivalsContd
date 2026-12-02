/** A tap note in one lane, scheduled in milliseconds from the start of audio. */
export class Note {
	/**
	 * @param {number} lane Zero-based lane index.
	 * @param {number} strumTime Scheduled hit time in milliseconds.
	 */
	constructor(lane, strumTime) {
		if (
			!Number.isInteger(lane) ||
			lane < 0 ||
			!Number.isFinite(strumTime) ||
			strumTime < 0
		) {
			throw new RangeError("Note lane and strumTime must be non-negative.");
		}
		this.lane = lane;
		this.strumTime = strumTime;
		/** @type {"pending" | "hit" | "missed"} */
		this.status = "pending";
	}
}
