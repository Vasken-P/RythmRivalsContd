// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Conductor from "../src/core/audio/Conductor.js";
import { Note } from "../src/core/chart/Chart.js";
import RhythmEngine from "../src/core/engine/RhythmEngine.js";

test("conductor follows audio time, calibration and tempo changes", () => {
	const clock = { currentTime: 0 };
	const conductor = new Conductor(clock, 120, [{ time: 2000, bpm: 60 }], 10);
	assert.equal(conductor.songPosition, 10);
	assert.equal(conductor.crochet, 500);
	assert.equal(conductor.stepCrochet, 125);
	clock.currentTime = 1.99;
	assert.equal(conductor.bpm, 60);
	assert.equal(conductor.beat, 4);
	clock.currentTime = 2.99;
	assert.equal(conductor.beat, 5);
	assert.equal(conductor.step, 20);
	clock.currentTime = 0;
	assert.equal(conductor.bpm, 120);
	assert.throws(() => new Conductor(clock, 0), RangeError);
	assert.throws(
		() =>
			new Conductor(clock, 120, [
				{ time: 100, bpm: 120 },
				{ time: 100, bpm: 60 },
			]),
		RangeError,
	);
});

test("presses respect lanes, exact boundaries, and one note per press", () => {
	const notes = [new Note(0, 1000), new Note(0, 1010), new Note(1, 1000)];
	const engine = new RhythmEngine(notes, 100);
	assert.equal(engine.press(2, 1000), null);
	assert.equal(engine.press(0, 900), "good");
	assert.equal(engine.press(0, 1010), "perfect");
	assert.equal(engine.press(1, 1100), "good");
	assert.equal(engine.score, 650);
	assert.equal(engine.combo, 3);
	assert.equal(engine.press(1, 1100), null);
});

test("late notes miss once and reset combo regardless of frame time", () => {
	const notes = [new Note(0, 1000), new Note(1, 1500), new Note(2, 1600)];
	const engine = new RhythmEngine(notes, 100);
	assert.equal(engine.press(0, 1000), "perfect");
	engine.update(1600);
	assert.equal(engine.misses, 0);
	engine.update(2000);
	engine.update(3000);
	assert.equal(engine.misses, 2);
	assert.equal(engine.combo, 0);
	assert.equal(engine.press(1, 3000), null);
});
