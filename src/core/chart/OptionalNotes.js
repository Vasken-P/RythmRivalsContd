import { Note } from "./Note.js";

const REQUIRED_CLEARANCE = 400;
const LANE_CLEARANCE = 1500;
const OPTIONAL_SPACING = 1500;

/**
 * Place bonus notes on half-beats only where required notes and holds leave room.
 * @param {Note[]} notes Required chart notes.
 * @param {number} bpm Initial chart tempo.
 * @param {number} laneCount Number of playable lanes.
 * @returns {Note[]} Optional notes, without changing the original chart.
 */
export function createOptionalNotes(notes, bpm, laneCount) {
	if (
		!Number.isFinite(bpm) ||
		bpm <= 0 ||
		!Number.isInteger(laneCount) ||
		laneCount < 1
	) {
		throw new RangeError(
			"Optional notes require a positive tempo and lane count.",
		);
	}
	if (notes.length === 0) return [];
	const required = [...notes].sort((a, b) => a.strumTime - b.strumTime);
	const halfBeat = 30000 / bpm;
	const first = required[0].strumTime;
	const last = required[required.length - 1].strumTime;
	/** @type {Note[]} */
	const optional = [];
	let previous = Number.NEGATIVE_INFINITY;
	let nextLane = 0;
	for (let beat = Math.ceil(first / halfBeat); beat * halfBeat < last; beat++) {
		const time = beat * halfBeat;
		if (time - previous < OPTIONAL_SPACING) continue;
		if (
			required.some(
				(note) =>
					time >= note.strumTime - REQUIRED_CLEARANCE &&
					time <= note.strumTime + note.duration + REQUIRED_CLEARANCE,
			)
		)
			continue;
		for (let offset = 0; offset < laneCount; offset++) {
			const lane = (nextLane + offset) % laneCount;
			if (
				required.some(
					(note) =>
						note.lane === lane &&
						time >= note.strumTime - LANE_CLEARANCE &&
						time <= note.strumTime + note.duration + LANE_CLEARANCE,
				)
			)
				continue;
			const note = new Note(lane, time);
			note.optional = true;
			optional.push(note);
			previous = time;
			nextLane = (lane + 1) % laneCount;
			break;
		}
	}
	return optional;
}
