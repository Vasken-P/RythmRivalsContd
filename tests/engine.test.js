// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Conductor from "../src/core/audio/Conductor.js";
import { Note } from "../src/core/chart/Note.js";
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

test("sustain pieces grant health without extra score or combo", () => {
	const notes = [new Note(0, 1000, 500)];
	const engine = new RhythmEngine(notes, 100, 120);
	engine.health = 80;
	engine.press(0, 1000);
	assert.equal(notes[0].status, "holding");
	engine.update(1500);
	assert.equal(notes[0].status, "hit");
	assert.equal(engine.health, 90);
	assert.equal(engine.score, 350);
	assert.equal(engine.combo, 1);
	assert.equal(engine.misses, 0);
});

test("sustain piece spacing follows the chart tempo", () => {
	const note = new Note(0, 1000, 500);
	const engine = new RhythmEngine([note], 100, 240);
	engine.health = 50;
	engine.press(0, 1000);
	engine.update(1249);
	assert.equal(engine.health, 60);
	assert.equal(note.status, "holding");
});

test("briefly released sustains can be recovered within each piece's window", () => {
	const notes = [new Note(0, 1000, 500), new Note(0, 1450)];
	const engine = new RhythmEngine(notes, 100, 120);
	engine.press(0, 1000);
	engine.release(0, 1100);
	assert.equal(engine.press(0, 1200), null);
	engine.update(1375);
	assert.equal(notes[0].status, "hit");
	engine.release(0, 1400);
	assert.equal(engine.press(0, 1450), "perfect");
	assert.equal(notes[1].status, "hit");
	assert.equal(engine.combo, 2);
	assert.equal(engine.misses, 0);
});

test("each expired sustain piece counts as a miss, but later pieces can be hit", () => {
	const notes = [new Note(0, 1000, 500)];
	const engine = new RhythmEngine(notes, 100, 120);
	engine.health = 80;
	engine.press(0, 1000);
	engine.release(0, 1100);
	engine.update(1225);
	assert.equal(engine.misses, 0);
	engine.update(1351);
	assert.equal(engine.misses, 2);
	assert.equal(engine.health, 64);
	assert.equal(engine.press(0, 1360), null);
	engine.update(1400);
	assert.equal(engine.misses, 2);
	assert.equal(engine.health, 66);
	assert.equal(notes[0].status, "missed");
	assert.equal(engine.combo, 0);
	assert.equal(engine.score, 350);
});

test("a missed hold head does not prevent catching later sustain pieces", () => {
	const note = new Note(0, 1000, 500);
	const engine = new RhythmEngine([note], 100, 120);
	engine.update(1101);
	assert.equal(engine.misses, 2);
	assert.equal(engine.press(0, 1200), null);
	engine.update(1400);
	assert.equal(engine.misses, 2);
	assert.equal(note.status, "missed");
});

test("octave notes require shift, award a bonus, and damage health when missed", () => {
	const notes = [
		new Note(0, 1000, 0, 1000, true),
		new Note(1, 1500, 0, 1500, true),
	];
	const engine = new RhythmEngine(notes, 100);
	assert.equal(engine.press(0, 1000), null);
	assert.equal(engine.press(0, 1000, true), "perfect");
	assert.equal(engine.score, 550);
	engine.press(1, 1500);
	engine.update(1601);
	assert.equal(notes[1].status, "missed");
	assert.equal(engine.health, 90);
	assert.equal(engine.misses, 1);
});

test("optional notes give bonus points without affecting health or combo", () => {
	const notes = [new Note(0, 1000), new Note(1, 2000)];
	notes.forEach((note) => {
		note.optional = true;
	});
	const engine = new RhythmEngine(notes, 100);
	engine.health = 80;
	engine.combo = 3;
	engine.update(1101);
	assert.equal(notes[0].status, "missed");
	assert.equal(engine.misses, 0);
	assert.equal(engine.health, 80);
	assert.equal(engine.combo, 3);
	assert.equal(engine.press(1, 2000), "perfect");
	assert.equal(engine.score, 200);
	assert.equal(engine.health, 80);
	assert.equal(engine.combo, 3);
});
