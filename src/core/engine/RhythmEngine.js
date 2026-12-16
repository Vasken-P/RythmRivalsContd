import { Note } from "../chart/Note.js";

export const NOTE_MISS_DAMAGE = 5;

const HEALTH_PENALTY = 5;

/** @typedef {{ note: Note, time: number, resolved: boolean }} SustainPiece */

/** Rendering-independent note judgement. */
export default class RhythmEngine {
	/**
	 * @param {Note[]} notes Notes for this play session.
	 * @param {number} safeZoneOffset Maximum timing error in milliseconds.
	 * @param {number} [bpm=120] Chart tempo used to space sustain pieces.
	 */
	constructor(notes, safeZoneOffset, bpm = 120) {
		if (!Number.isFinite(safeZoneOffset) || safeZoneOffset <= 0) {
			throw new RangeError("Hit window must be positive.");
		}
		if (!Number.isFinite(bpm) || bpm <= 0) {
			throw new RangeError("BPM must be positive.");
		}
		this.notes = [...notes].sort((a, b) => a.strumTime - b.strumTime);
		this.safeZoneOffset = safeZoneOffset;
		this.score = 0;
		this.combo = 0;
		this.misses = 0;
		/** @type {Map<number, number>} */
		this.heldSince = new Map();
		/** @type {Map<Note, number>} */
		this.remainingSustains = new Map();
		/** @type {Set<Note>} */
		this.failedSustains = new Set();
		/** @type {Set<Note>} */
		this.brokenSustains = new Set();
		/** @type {SustainPiece[]} */
		this.sustains = [];
		const step = 60000 / bpm / 4;
		for (const note of this.notes) {
			const count = Math.round(note.duration / step);
			if (count === 0) continue;
			this.remainingSustains.set(note, count);
			for (let index = 0; index < count; index++) {
				this.sustains.push({
					note,
					time: note.strumTime + index * step,
					resolved: false,
				});
			}
		}
	}

	/** @type {number} */
	_health = 100;

	/** @type {Set<(health: number) => void>} */
	healthObservers = new Set();

	/** @returns {number} Current health. */
	get health() {
		return this._health;
	}

	/** @param {number} health Updated health. */
	set health(health) {
		const nextHealth = Math.max(0, Math.min(100, health));
		if (nextHealth === this._health) return;
		this._health = nextHealth;
		for (const observer of this.healthObservers) observer(nextHealth);
	}

	/**
	 * Subscribe to health changes. The observer is called immediately with the
	 * current value and again whenever health changes.
	 * @param {(health: number) => void} observer Health-change observer.
	 * @returns {() => void} Unsubscribe callback.
	 */
	subscribeHealth(observer) {
		this.healthObservers.add(observer);
		observer(this.health);
		return () => {
			this.healthObservers.delete(observer);
		};
	}

	/**
	 * Resolves head misses and sustain pieces in song-time order.
	 * @param {number} time Song time in milliseconds.
	 * @param {number} [missGrace=0] Extra time for delayed keyboard events.
	 * @returns {void}
	 */
	update(time, missGrace = 0) {
		const judgedTime = time - missGrace;
		/** @type {{ time: number, note: Note, sustain?: SustainPiece, hit: boolean }[]} */
		const events = [];
		for (const note of this.notes) {
			if (
				note.status === "pending" &&
				judgedTime - note.strumTime > this.safeZoneOffset
			) {
				events.push({
					time: note.strumTime + this.safeZoneOffset,
					note,
					hit: false,
				});
			}
		}
		for (const sustain of this.sustains) {
			if (sustain.resolved || sustain.time > judgedTime) continue;
			const heldAt = this.heldSince.get(sustain.note.lane);
			if (
				!this.brokenSustains.has(sustain.note) &&
				heldAt !== undefined &&
				heldAt <= judgedTime &&
				heldAt <= sustain.time + this.safeZoneOffset
			) {
				events.push({
					time: Math.max(sustain.time, heldAt),
					note: sustain.note,
					sustain,
					hit: true,
				});
			} else if (judgedTime > sustain.time + this.safeZoneOffset) {
				events.push({
					time: sustain.time + this.safeZoneOffset,
					note: sustain.note,
					sustain,
					hit: false,
				});
			}
		}
		events.sort((a, b) => a.time - b.time);
		for (const event of events) {
			if (event.sustain) {
				event.sustain.resolved = true;
				const remaining = (this.remainingSustains.get(event.note) ?? 0) - 1;
				this.remainingSustains.set(event.note, remaining);
				if (event.hit) {
					if (!event.note.optional)
						this.health = Math.min(100, this.health + 1);
				} else {
					this.failedSustains.add(event.note);
				}
				if (remaining === 0 && event.note.status === "holding")
					event.note.status = this.failedSustains.has(event.note)
						? "missed"
						: "hit";
			} else {
				this.miss(event.note);
			}
			if (this.health === 0) break;
		}
	}

	/**
	 * Judges the earliest eligible note in the pressed lane. Empty presses do not
	 * penalize the player, and one press can hit at most one note.
	 * @param {number} lane Zero-based lane index.
	 * @param {number} time Song time at the keydown, in milliseconds.
	 * @param {boolean} [shift=false] Whether Shift is held.
	 * @returns {"perfect" | "good" | null} Judgement, or null for an empty press.
	 */
	press(lane, time, shift = false) {
		this.update(time);
		if (this.health === 0) return null;
		if (!this.heldSince.has(lane)) this.heldSince.set(lane, time);
		const note = this.notes.find(
			(candidate) =>
				candidate.status === "pending" &&
				candidate.lane === lane &&
				Math.abs(candidate.strumTime - time) <= this.safeZoneOffset,
		);
		if (!note || (note.octave && !shift)) {
			this.update(time);
			return null;
		}
		note.status = this.hasPendingSustain(note) ? "holding" : "hit";
		const judgement =
			Math.abs(note.strumTime - time) <= 45 ? "perfect" : "good";
		if (note.optional) {
			this.score += judgement === "perfect" ? 200 : 100;
			this.update(time);
			return judgement;
		}
		this.combo++;
		this.health = Math.min(100, this.health + 1);
		this.score +=
			(judgement === "perfect" ? 350 : 150) + (note.octave ? 200 : 0);
		this.update(time);
		return judgement;
	}

	/**
	 * @param {number} lane Released lane.
	 * @param {number} time Song time in milliseconds.
	 * @returns {void}
	 */
	release(lane, time) {
		this.update(time);
		this.heldSince.delete(lane);
		for (const note of this.notes) {
			if (
				note.lane === lane &&
				note.status === "holding" &&
				this.hasPendingSustain(note)
			) {
				this.brokenSustains.add(note);
			}
		}
	}

	/**
	 * @param {Note} note Hold head.
	 * @returns {boolean} Whether any sustain pieces remain unresolved.
	 */
	hasPendingSustain(note) {
		return (this.remainingSustains.get(note) ?? 0) > 0;
	}

	/**
	 * Restore a lane held during pause without judging another head.
	 * @param {number} lane Lane to hold.
	 * @param {number} time Song time in milliseconds.
	 * @returns {void}
	 */
	hold(lane, time) {
		this.update(time);
		if (!this.heldSince.has(lane)) this.heldSince.set(lane, time);
		this.update(time);
	}

	/** @param {Note} note Failed note. @returns {void} */
	miss(note) {
		note.status = "missed";
		this.penalize(note);
	}

	/** @param {Note} note Note whose head or sustain was missed. @returns {void} */
	penalize(note) {
		if (note.optional) return;
		this.combo = 0;
		this.misses++;
		this.health = Math.max(0, this.health - NOTE_MISS_DAMAGE);

		this.health = Math.max(0, this.health - HEALTH_PENALTY);
	}
}
