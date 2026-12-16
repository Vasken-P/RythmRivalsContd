// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ChartParser from "../src/core/chart/ChartParser.js";
import { Note } from "../src/core/chart/Note.js";
import RhythmEngine from "../src/core/engine/RhythmEngine.js";

const CHART = `[Song]
{
  Name = "Test Song"
  Resolution = 192
}
[SyncTrack]
{
  0 = B 120000
}
[EasySingle]
{
  192 = N 2 96
}`;

test("chart parser converts note ticks and durations to audio milliseconds", () => {
	const chart = ChartParser.parse(CHART, "EasySingle");
	const [note] = chart.notes;

	assert.equal(chart.bpm, 120);
	assert.equal(chart.resolution, 192);
	assert.equal(chart.metadata.Name, "Test Song");
	assert.ok(note instanceof Note);
	assert.equal(chart.maxLane, 2);
	assert.equal(note.tick, 192);
	assert.equal(note.lane, 2);
	assert.equal(note.strumTime, 500);
	assert.equal(note.duration, 250);
});

test("chart parser follows tempo changes for notes and holds", () => {
	const tempoChangeChart = CHART.replace(
		"0 = B 120000",
		"0 = B 120000\n  384 = B 60000",
	).replace("192 = N 2 96", "288 = N 2 192\n  576 = N 1 0");
	const chart = ChartParser.parse(tempoChangeChart, "EasySingle");

	assert.equal(chart.bpm, 120);
	assert.equal(chart.notes[0].strumTime, 750);
	assert.equal(chart.notes[0].duration, 750);
	assert.equal(chart.notes[1].strumTime, 2000);
});

test("chart parser reports missing difficulties and unsupported lanes", () => {
	assert.throws(
		() => ChartParser.parse(CHART, "ExpertSingle"),
		/selected difficulty section/,
	);
	const sixthLaneChart = ChartParser.parse(
		CHART.replace("192 = N 2 96", "192 = N 5 96"),
		"EasySingle",
	);
	assert.equal(sixthLaneChart.notes[0].lane, 5);
	assert.equal(sixthLaneChart.maxLane, 5);
	const seventhLaneChart = ChartParser.parse(
		CHART.replace("192 = N 2 96", "192 = N 6 96"),
		"EasySingle",
	);
	assert.equal(seventhLaneChart.notes[0].lane, 6);
	const eighthLaneChart = ChartParser.parse(
		CHART.replace("192 = N 2 96", "192 = N 7 96"),
		"EasySingle",
	);
	assert.equal(eighthLaneChart.notes[0].lane, 7);
	assert.equal(eighthLaneChart.maxLane, 7);
	assert.throws(
		() =>
			ChartParser.parse(
				CHART.replace("192 = N 2 96", "192 = N 8 96"),
				"EasySingle",
			),
		/unsupported/,
	);
});

test("legacy chart events do not change notes or require a modifier", () => {
	const chart = ChartParser.parse(
		CHART.replace(
			"192 = N 2 96",
			'192 = E "octave 2"\n  192 = N 2 96\n  192 = E "octave 1"',
		),
	);
	assert.equal(chart.notes.length, 1);
	const engine = new RhythmEngine(chart.notes, 100);
	assert.equal(engine.press(2, 500), "perfect");
	assert.equal(engine.score, 350);
});

test("Tell Me You Know's formerly marked notes play as regular notes", () => {
	const text = readFileSync(
		new URL("../assets/songs/TMYK/notes.chart", import.meta.url),
		"utf8",
	);
	const chart = ChartParser.parse(text, "ExpertSingle");
	const note = chart.notes.find(
		(entry) => entry.tick === 1536 && entry.lane === 1,
	);
	assert.ok(note);
	const engine = new RhythmEngine([note], 100);
	assert.equal(engine.press(note.lane, note.strumTime), "perfect");
	assert.equal(engine.score, 350);
});
