// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { songDefinitions } from "../src/config/songs.js";
import ChartParser from "../src/core/chart/ChartParser.js";
import { Note } from "../src/core/chart/Note.js";
import { createOptionalNotes } from "../src/core/chart/OptionalNotes.js";
import { SongName } from "../src/enums.js";

test("optional notes use sparse gaps and avoid nearby notes and holds", () => {
	const definition = songDefinitions[SongName.Witches];
	const chart = ChartParser.parse(
		readFileSync(
			new URL(`../${definition.chartPath}`, import.meta.url),
			"utf8",
		),
		definition.difficulty,
	);
	const bonus = createOptionalNotes(
		chart.notes,
		chart.tempoMap,
		chart.maxLane + 1,
	);
	assert.ok(bonus.length > 0);
	for (const [index, note] of bonus.entries()) {
		assert.equal(note.optional, true);
		assert.ok(note.lane <= chart.maxLane);
		assert.ok(note.strumTime > chart.notes[0].strumTime);
		assert.ok(note.strumTime < chart.notes.at(-1).strumTime);
		if (index > 0)
			assert.ok(note.strumTime - bonus[index - 1].strumTime >= 1500);
		for (const required of chart.notes) {
			assert.ok(
				note.strumTime < required.strumTime - 400 ||
					note.strumTime > required.strumTime + required.duration + 400,
			);
			if (note.lane === required.lane) {
				assert.ok(
					note.strumTime < required.strumTime - 1500 ||
						note.strumTime > required.strumTime + required.duration + 1500,
				);
			}
		}
	}
});

test("dense charts and long holds do not force bonus notes", () => {
	const notes = [new Note(0, 0, 5000), new Note(1, 5000)];
	const tempoMap = [{ tick: 0, bpm: 120, time: 0, beat: 0 }];
	assert.deepEqual(createOptionalNotes(notes, tempoMap, 2), []);
	assert.deepEqual(createOptionalNotes([], tempoMap, 2), []);
	assert.throws(
		() => createOptionalNotes(notes, [{ ...tempoMap[0], bpm: 0 }], 2),
		RangeError,
	);
});

test("optional notes follow the beat grid across tempo changes", () => {
	const notes = [new Note(0, 0), new Note(1, 6000)];
	const tempoMap = [
		{ tick: 0, bpm: 120, time: 0, beat: 0 },
		{ tick: 384, bpm: 90, time: 1000, beat: 2 },
	];
	const bonus = createOptionalNotes(notes, tempoMap, 2);

	assert.ok(bonus.some((note) => Math.abs(note.strumTime - 11000 / 3) < 1e-9));
});
