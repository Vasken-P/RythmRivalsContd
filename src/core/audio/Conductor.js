/**
 * Converts an audio playback clock into calibrated song time and musical time.
 * The clock's currentTime is measured in seconds, like an HTMLAudioElement.
 */
export default class Conductor {
	/**
	 * @param {{ currentTime: number }} clock Audio playback clock.
	 * @param {number} bpm Starting beats per minute.
	 * @param {{ time: number, bpm: number }[]} [changes] Tempo changes in milliseconds.
	 * @param {number} [offset] Calibration added to playback time in milliseconds.
	 */
	constructor(clock, bpm, changes = [], offset = 0) {
		if (!Number.isFinite(bpm) || bpm <= 0 || !Number.isFinite(offset)) {
			throw new RangeError("BPM must be positive and offset must be finite.");
		}
		this.clock = clock;
		this.offset = offset;
		this.safeZoneOffset = 1000 / 6;
		/** @type {{ time: number, bpm: number, beat: number }[]} */
		this.bpmChangeMap = [{ time: 0, bpm, beat: 0 }];
		for (const change of changes) {
			const previous = this.bpmChangeMap[this.bpmChangeMap.length - 1];
			if (
				!Number.isFinite(change.time) ||
				change.time <= previous.time ||
				!Number.isFinite(change.bpm) ||
				change.bpm <= 0
			) {
				throw new RangeError(
					"Tempo changes must have increasing positive times and BPMs.",
				);
			}
			this.bpmChangeMap.push({
				...change,
				beat:
					previous.beat +
					((change.time - previous.time) * previous.bpm) / 60000,
			});
		}
	}

	/** @returns {number} Calibrated playback time in milliseconds. */
	get songPosition() {
		return this.clock.currentTime * 1000 + this.offset;
	}

	/** @returns {{ time: number, bpm: number, beat: number }} Active tempo segment. */
	get currentChange() {
		let current = this.bpmChangeMap[0];
		for (const change of this.bpmChangeMap) {
			if (change.time > this.songPosition) break;
			current = change;
		}
		return current;
	}

	/** @returns {number} Active tempo in beats per minute. */
	get bpm() {
		return this.currentChange.bpm;
	}

	/** @returns {number} Milliseconds per beat. */
	get crochet() {
		return 60000 / this.bpm;
	}

	/** @returns {number} Milliseconds per quarter-beat step. */
	get stepCrochet() {
		return this.crochet / 4;
	}

	/** @returns {number} Continuous beat position, including partial beats. */
	get beat() {
		const change = this.currentChange;
		return change.beat + (this.songPosition - change.time) / this.crochet;
	}

	/** @returns {number} Continuous quarter-beat step position. */
	get step() {
		return this.beat * 4;
	}
}
