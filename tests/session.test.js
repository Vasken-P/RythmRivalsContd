// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Timer from "../lib/Timer.js";
import { Note } from "../src/core/chart/Note.js";
import PlaySession from "../src/game/play/PlaySession.js";

test("input is judged at audio time and pause freezes the transport", () => {
	const canvas = new EventTarget();
	const sources = [];
	const context = {
		currentTime: 0,
		sampleRate: 100,
		state: "running",
		createBuffer(_channels, length, sampleRate) {
			return {
				duration: length / sampleRate,
				getChannelData: () => new Float32Array(length),
			};
		},
		createBufferSource() {
			const source = { connect() {}, disconnect() {}, start() {}, stop() {} };
			sources.push(source);
			return source;
		},
	};
	const session = new PlaySession(canvas, { context });
	const press = (code, repeat = false) => {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { code, repeat });
		canvas.dispatchEvent(event);
	};

	context.currentTime = 1.5;
	press("KeyQ");
	assert.equal(session.engine.score, 350);
	press("KeyW", true);
	assert.equal(session.engine.score, 350);
	press("KeyP");
	context.currentTime = 5;
	session.update();
	assert.equal(session.conductor.songPosition, 1500);
	assert.equal(session.engine.misses, 0);
	press("KeyP");
	context.currentTime = 5.5;
	press("KeyW");
	assert.equal(session.engine.score, 700);
	context.currentTime = 7.5;
	press("KeyY");
	assert.equal(session.engine.score, 1050);
	context.currentTime = 8;
	press("KeyU");
	assert.equal(session.engine.score, 1400);
	context.currentTime = 8.5;
	press("KeyI");
	assert.equal(session.engine.score, 1750);
	assert.equal(sources.length, 2);
	session.dispose();
	context.currentTime = 6;
	press("KeyD");
	assert.equal(session.engine.score, 1750);
});

test("chart time advances before audio starts at the first note hit", () => {
	const canvas = new EventTarget();
	const sources = [];
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource() {
			const source = { connect() {}, disconnect() {}, start() {}, stop() {} };
			sources.push(source);
			return source;
		},
	};
	const timer = new Timer();
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [new Note(0, 2000)],
			audioBuffer: { duration: 5 },
			audioStartDelay: 2,
			timer,
		},
	);

	context.currentTime = 1.5;
	timer.update(1.5);
	assert.equal(session.conductor.songPosition, 1500);
	assert.equal(sources.length, 0);

	context.currentTime = 2;
	timer.update(0.5);
	assert.equal(session.conductor.songPosition, 2000);
	assert.equal(session.clock.currentTime, 0);
	assert.equal(sources.length, 1);
	session.dispose();
});

test("negative audio delay starts audio immediately and waits before chart time", () => {
	const canvas = new EventTarget();
	const sources = [];
	const timer = new Timer();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource() {
			const source = { connect() {}, disconnect() {}, start() {}, stop() {} };
			sources.push(source);
			return source;
		},
	};
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [new Note(0, 500), new Note(1, 0)],
			audioBuffer: { duration: 2 },
			audioStartDelay: -0.5,
			timer,
		},
	);

	assert.equal(sources.length, 1);
	assert.equal(session.clock.currentTime, 0);
	assert.equal(session.chartStarted, false);
	assert.equal(
		session.engine.notes.find((note) => note.lane === 0).strumTime,
		500,
	);
	assert.equal(
		session.engine.notes.find((note) => note.lane === 1).strumTime,
		0,
	);

	const earlyPress = new Event("keydown", { cancelable: true });
	Object.assign(earlyPress, { code: "KeyW", repeat: false });
	canvas.dispatchEvent(earlyPress);
	assert.equal(session.engine.score, 0);

	context.currentTime = 0.25;
	timer.update(0.25);
	session.togglePause();
	context.currentTime = 4;
	session.togglePause();
	timer.update(0.24);
	assert.equal(session.chartStarted, false);
	context.currentTime = 4.26;
	timer.update(0.02);
	assert.equal(session.chartStarted, true);
	assert.equal(session.conductor.songPosition, 0);

	const press = (code) => {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { code, repeat: false });
		canvas.dispatchEvent(event);
	};
	press("KeyW");
	assert.equal(session.engine.score, 350);
	context.currentTime = 4.76;
	press("KeyQ");
	assert.equal(session.engine.score, 700);
	session.dispose();
});

test("pausing and disposing cancel the pending audio start", () => {
	const canvas = new EventTarget();
	const sources = [];
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource() {
			const source = { connect() {}, disconnect() {}, start() {}, stop() {} };
			sources.push(source);
			return source;
		},
	};
	const timer = new Timer();
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [new Note(0, 2000)],
			audioBuffer: { duration: 5 },
			audioStartDelay: 2,
			timer,
		},
	);

	context.currentTime = 1;
	timer.update(1);
	session.togglePause();
	context.currentTime = 4;
	timer.update(3);
	assert.equal(sources.length, 0);

	session.togglePause();
	timer.update(0.5);
	context.currentTime = 4.5;
	assert.equal(sources.length, 0);
	timer.update(0.5);
	context.currentTime = 5;
	assert.equal(sources.length, 1);
	assert.equal(session.conductor.songPosition, 2000);
	session.dispose();
});

test("disposing a session cancels its pending audio start", () => {
	const canvas = new EventTarget();
	const sources = [];
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource() {
			const source = { connect() {}, disconnect() {}, start() {}, stop() {} };
			sources.push(source);
			return source;
		},
	};
	const timer = new Timer();
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [new Note(0, 2000)],
			audioBuffer: { duration: 5 },
			audioStartDelay: 2,
			timer,
		},
	);

	session.dispose();
	timer.update(2);
	assert.equal(sources.length, 0);
});
