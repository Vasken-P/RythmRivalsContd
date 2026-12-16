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

test("health subscribers receive the current value and subsequent changes", () => {
	const engine = new RhythmEngine([new Note(0, 1000)], 100);
	const healthUpdates = [];
	const unsubscribe = engine.subscribeHealth((health) =>
		healthUpdates.push(health),
	);

	engine.health = 80;
	engine.health = 80;
	engine.press(0, 1000);
	assert.deepEqual(healthUpdates, [100, 80, 81]);

	unsubscribe();
	engine.health = 60;
	assert.deepEqual(healthUpdates, [100, 80, 81]);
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

test("held sustain pieces restore health without extra score or combo", () => {
	const notes = [new Note(0, 1000, 500)];
	const engine = new RhythmEngine(notes, 100, 120);
	engine.health = 80;
	engine.press(0, 1000);
	assert.equal(notes[0].status, "holding");
	engine.update(1500);
	assert.equal(notes[0].status, "hit");
	assert.equal(engine.health, 85);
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
	assert.equal(engine.health, 55);
	assert.equal(note.status, "holding");
});

test("released sustain pieces are unrecoverable without score or health loss", () => {
	const notes = [new Note(0, 1000, 500), new Note(0, 1600)];
	const engine = new RhythmEngine(notes, 100, 120);
	engine.health = 50;
	engine.press(0, 1000);
	engine.release(0, 1100);
	assert.equal(engine.press(0, 1200), null);
	engine.update(1500);
	assert.equal(notes[0].status, "missed");
	assert.equal(engine.score, 350);
	assert.equal(engine.health, 52);
	assert.equal(engine.press(0, 1600), "perfect");
	assert.equal(notes[1].status, "hit");
	assert.equal(engine.score, 700);
	assert.equal(engine.combo, 2);
	assert.equal(engine.misses, 0);
});

test("releasing a hold permanently breaks its remaining sustain pieces", () => {
	const notes = [new Note(0, 1000, 500)];
	const engine = new RhythmEngine(notes, 100, 120);
	engine.health = 50;
	engine.press(0, 1000);
	engine.release(0, 1100);
	assert.equal(engine.press(0, 1200), null);
	assert.equal(engine.score, 350);
	engine.press(0, 1250);
	engine.update(1500);
	assert.equal(engine.misses, 0);
	assert.equal(engine.health, 52);
	assert.equal(engine.score, 350);
	assert.equal(notes[0].status, "missed");
	assert.equal(engine.combo, 1);
});

test("a missed hold head does not prevent catching later sustain pieces", () => {
	const note = new Note(0, 1000, 500);
	const engine = new RhythmEngine([note], 100, 120);
	engine.update(1101);
	assert.equal(engine.misses, 1);
	assert.equal(engine.press(0, 1200), null);
	engine.update(1400);
	assert.equal(engine.misses, 1);
	assert.equal(note.status, "missed");
	assert.equal(engine.health, 98);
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
	assert.equal(engine.health, 95);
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
