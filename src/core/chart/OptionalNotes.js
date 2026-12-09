import { Note } from "./Note.js";

const REQUIRED_CLEARANCE = 400;
const LANE_CLEARANCE = 1500;
const OPTIONAL_SPACING = 1500;

/**
 * Place bonus notes on half-beats only where required notes and holds leave room.
 * @param {Note[]} notes Required chart notes.
 * @param {readonly TempoChange[]} tempoMap Chart tempo changes.
 * @param {number} laneCount Number of playable lanes.
 * @returns {Note[]} Optional notes, without changing the original chart.
 */
export function createOptionalNotes(notes, tempoMap, laneCount) {
	if (
		!Array.isArray(tempoMap) ||
		tempoMap.length === 0 ||
		!Number.isFinite(tempoMap[0].bpm) ||
		tempoMap[0].bpm <= 0 ||
		!Number.isInteger(laneCount) ||
		laneCount < 1
	) {
		throw new RangeError(
			"Optional notes require a positive tempo and lane count.",
		);
	}
	for (let index = 0; index < tempoMap.length; index++) {
		const change = tempoMap[index];
		const previous = tempoMap[index - 1];
		if (
			!Number.isFinite(change.time) ||
			!Number.isFinite(change.beat) ||
			!Number.isFinite(change.bpm) ||
			change.bpm <= 0 ||
			(previous &&
				(change.time <= previous.time || change.beat <= previous.beat))
		) {
			throw new RangeError("Optional notes require a valid tempo map.");
		}
	}
	if (notes.length === 0) return [];
	const required = [...notes].sort((a, b) => a.strumTime - b.strumTime);
	const first = required[0].strumTime;
	const last = required[required.length - 1].strumTime;
	/** @type {number[]} */
	const candidateTimes = [];
	for (let index = 0; index < tempoMap.length; index++) {
		const segment = tempoMap[index];
		if (segment.time >= last) break;
		const next = tempoMap[index + 1];
		const firstHalfBeat = Math.ceil(segment.beat * 2 - 1e-9);
		for (
			let halfBeat = firstHalfBeat;
			halfBeat / 2 < (next?.beat ?? Number.POSITIVE_INFINITY) - 1e-9;
			halfBeat++
		) {
			const beat = halfBeat / 2;
			const time =
				segment.time + ((beat - segment.beat) * 60000) / segment.bpm;
			if (time >= last) break;
			if (time >= first) candidateTimes.push(time);
		}
	}
	/** @type {Note[]} */
	const optional = [];
	let previous = Number.NEGATIVE_INFINITY;
	let nextLane = 0;
	for (const time of candidateTimes) {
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
