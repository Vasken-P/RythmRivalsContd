const FIRST_ATTACK = 2500;
const THROW_DURATION = 900;
const LEFT_TRAVEL = 1500;
const RIGHT_TRAVEL = 900;
const COOLDOWN = 8000;
const HITS_PER_VOLLEY = 5;

/** Song-time driven boss score and alternating spacebar attack. */
export default class BossBattle {
	/**
	 * @param {import("../../core/chart/Note.js").Note[]} notes Chart notes.
	 * @param {number} hitWindow Attack timing window in milliseconds.
	 */
	constructor(notes, hitWindow) {
		this.scoringNotes = notes
			.filter((note) => !note.optional)
			.sort((a, b) => a.strumTime - b.strumTime);
		this.hitWindow = hitWindow;
		this.score = 0;
		this.scoreIndex = 0;
		this.nextAttack = FIRST_ATTACK;
		/** @type {{ side: "left" | "right", start: number, time: number, hits: number } | null} */
		this.attack = null;
		this.throwStart = -Infinity;
	}

	/**
	 * Advance boss score and attack against the chart clock.
	 * @param {number} time Song time in milliseconds.
	 * @param {number} endTime Last playable song time in milliseconds.
	 * @param {number} [grace=0] Extra time for delayed keyboard events.
	 * @returns {boolean} Whether the player missed an attack.
	 */
	update(time, endTime, grace = 0) {
		while (
			this.scoreIndex < this.scoringNotes.length &&
			this.scoringNotes[this.scoreIndex].strumTime <= time
		) {
			this.score += 250;
			this.scoreIndex++;
		}
		if (
			!this.attack &&
			time >= this.nextAttack &&
			this.nextAttack +
				THROW_DURATION +
				3 * LEFT_TRAVEL +
				2 * RIGHT_TRAVEL +
				this.hitWindow <=
				endTime
		) {
			this.throwStart = this.nextAttack;
			const start = this.throwStart + THROW_DURATION;
			this.attack = { side: "left", start, time: start + LEFT_TRAVEL, hits: 0 };
		}
		if (this.attack && time - grace > this.attack.time + this.hitWindow) {
			this.nextAttack = this.attack.time + this.hitWindow + COOLDOWN;
			this.attack = null;
			return true;
		}
		return false;
	}

	/**
	 * Counter one attack note; a volley ends after five successful counters.
	 * @param {number} time Input time in milliseconds.
	 * @returns {boolean} Whether the note was countered.
	 */
	press(time) {
		if (!this.attack || Math.abs(time - this.attack.time) > this.hitWindow)
			return false;
		const hits = this.attack.hits + 1;
		if (hits === HITS_PER_VOLLEY) {
			this.attack = null;
			this.nextAttack = time + COOLDOWN;
		} else {
			const side = this.attack.side === "left" ? "right" : "left";
			const travel = side === "right" ? RIGHT_TRAVEL : LEFT_TRAVEL;
			this.attack = { side, start: time, time: time + travel, hits };
		}
		return true;
	}
}
