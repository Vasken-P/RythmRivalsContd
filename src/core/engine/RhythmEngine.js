import { Note } from "../chart/Chart.js";

/** Rendering-independent tap-note judgement. */
export default class RhythmEngine {
	/**
	 * @param {Note[]} notes Notes for this play session.
	 * @param {number} safeZoneOffset Maximum timing error in milliseconds.
	 */
	constructor(notes, safeZoneOffset) {
		if (!Number.isFinite(safeZoneOffset) || safeZoneOffset <= 0) {
			throw new RangeError("Hit window must be positive.");
		}
		this.notes = [...notes].sort((a, b) => a.strumTime - b.strumTime);
		this.safeZoneOffset = safeZoneOffset;
		this.score = 0;
		this.combo = 0;
		this.misses = 0;
	}

	/**
	 * Marks expired notes missed. The boundary itself remains hittable.
	 * @param {number} time Song time in milliseconds.
	 * @returns {void}
	 */
	update(time) {
		for (const note of this.notes) {
			if (
				note.status === "pending" &&
				time - note.strumTime > this.safeZoneOffset
			) {
				note.status = "missed";
				this.combo = 0;
				this.misses++;
			}
		}
	}

	/**
	 * Judges the earliest eligible note in the pressed lane. Empty presses do not
	 * penalize the player, and one press can hit at most one note.
	 * @param {number} lane Zero-based lane index.
	 * @param {number} time Song time at the keydown, in milliseconds.
	 * @returns {"perfect" | "good" | null} Judgement, or null for an empty press.
	 */
	press(lane, time) {
		this.update(time);
		const note = this.notes.find(
			(candidate) =>
				candidate.status === "pending" &&
				candidate.lane === lane &&
				Math.abs(candidate.strumTime - time) <= this.safeZoneOffset,
		);
		if (!note) return null;
		note.status = "hit";
		this.combo++;
		const judgement =
			Math.abs(note.strumTime - time) <= 45 ? "perfect" : "good";
		this.score += judgement === "perfect" ? 350 : 150;
		return judgement;
	}
}
