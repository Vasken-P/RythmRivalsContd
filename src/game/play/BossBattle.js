const FIRST_ATTACK = 2500;
export const THROW_DURATION = 900;
export const PERCUSSION_JUMP_DURATION = 600;
const NOTE_TRAVEL = 1500;
const INITIAL_FALL = 1500;
const FALL_DECREMENT = 100;
const COOLDOWN = 8000;
const HITS_PER_VOLLEY = 5;
const VOLLEY_DURATION =
	HITS_PER_VOLLEY * INITIAL_FALL -
	(FALL_DECREMENT * HITS_PER_VOLLEY * (HITS_PER_VOLLEY - 1)) / 2 +
	(HITS_PER_VOLLEY - 1) * PERCUSSION_JUMP_DURATION;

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
		this.notes = notes;
		/** @type {import("../../core/chart/Note.js").Note | null} */
		this.specialNote = null;
		/** @type {{ side: "left" | "right", start: number, time: number, hits: number, fromProgress?: number } | null} */
		this.attack = null;
		this.throwStart = -Infinity;
		/** @type {{ time: number, side: "left" | "right" | "chart", count: number, lane: number } | null} */
		this.impact = null;
	}

	/**
	 * Advance boss score and attack against the chart clock.
	 * @param {number} time Song time in milliseconds.
	 * @param {number} endTime Last playable song time in milliseconds.
	 * @param {number} [grace=0] Extra time for delayed keyboard events.
	 * @returns {"special" | "bounce" | null} Missed attack type, if any.
	 */
	update(time, endTime, grace = 0) {
		while (
			this.scoreIndex < this.scoringNotes.length &&
			this.scoringNotes[this.scoreIndex].strumTime <= time
		) {
			this.score += 250;
			this.scoreIndex++;
		}
		if (!this.attack && !this.specialNote && time >= this.nextAttack) {
			this.specialNote =
				this.scoringNotes.find(
					(note) =>
						note.status === "pending" &&
						!note.octave &&
						note.duration === 0 &&
						note.strumTime >= time + THROW_DURATION + NOTE_TRAVEL &&
						note.strumTime +
							VOLLEY_DURATION +
							(HITS_PER_VOLLEY + 1) * this.hitWindow +
							100 <=
							endTime &&
						!this.notes.some(
							(other) =>
								other !== note &&
								other.lane === note.lane &&
								other.strumTime <= note.strumTime &&
								note.strumTime - other.strumTime <= 2 * this.hitWindow,
						),
				) ?? null;
			if (this.specialNote) {
				this.throwStart =
					this.specialNote.strumTime - NOTE_TRAVEL - THROW_DURATION;
			} else {
				this.nextAttack = Infinity;
			}
		}
		if (this.specialNote?.status === "missed") {
			this.nextAttack = this.specialNote.strumTime + this.hitWindow + COOLDOWN;
			this.specialNote = null;
			return "special";
		}
		if (this.attack && time - grace > this.attack.time + this.hitWindow) {
			this.nextAttack = this.attack.time + this.hitWindow + COOLDOWN;
			this.attack = null;
			return "bounce";
		}
		return null;
	}

	/**
	 * Start the bounce chain only after the selected chart note is hit.
	 * @param {number} time Input time in milliseconds.
	 * @returns {boolean} Whether the special note started a chain.
	 */
	startChain(time) {
		if (this.specialNote?.status !== "hit") return false;
		this.impact = {
			time,
			side: "chart",
			count: 0,
			lane: this.specialNote.lane,
		};
		this.specialNote = null;
		this.attack = {
			side: "left",
			start: time,
			time: time + INITIAL_FALL,
			hits: 0,
		};
		return true;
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
		const fallStart =
			this.attack.start + (this.attack.hits > 0 ? PERCUSSION_JUMP_DURATION : 0);
		const fromProgress = Math.max(
			0,
			Math.min(1.1, (time - fallStart) / (this.attack.time - fallStart)),
		);
		this.impact = { time, side: this.attack.side, count: hits, lane: -1 };
		if (hits === HITS_PER_VOLLEY) {
			this.attack = null;
			this.nextAttack = time + COOLDOWN;
		} else {
			const side = this.attack.side === "left" ? "right" : "left";
			const travel = INITIAL_FALL - hits * FALL_DECREMENT;
			this.attack = {
				side,
				start: time,
				time: time + PERCUSSION_JUMP_DURATION + travel,
				hits,
				fromProgress,
			};
		}
		return true;
	}
}
