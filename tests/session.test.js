// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Timer from "../lib/Timer.js";
import { Note } from "../src/core/chart/Note.js";
import PlaySession from "../src/game/play/PlaySession.js";

test("countdown freezes both transports and restarts after pausing", () => {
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
			notes: [new Note(0, 1000)],
			audioBuffer: { duration: 5 },
			audioStartDelay: 1,
			timer,
			countdown: 3,
			lanes: ["KeyA", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI"],
		},
	);
	const key = (type, code) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code, repeat: false });
		canvas.dispatchEvent(event);
	};
	context.currentTime = 2;
	session.update(2);
	key("keydown", "KeyA");
	assert.equal(session.engine.score, 0);
	assert.equal(session.conductor.songPosition, 0);
	assert.equal(sources.length, 0);
	session.togglePause();
	context.currentTime = 10;
	session.update(8);
	session.togglePause();
	assert.equal(session.countdown, 3);
	context.currentTime = 13;
	session.update(3);
	timer.update(3);
	key("keyup", "KeyA");
	assert.equal(session.conductor.songPosition, 0);
	assert.equal(sources.length, 0);
	context.currentTime = 14;
	timer.update(1);
	key("keydown", "KeyQ");
	assert.equal(session.engine.score, 0);
	key("keydown", "KeyA");
	assert.equal(session.engine.score, 350);
	assert.equal(sources.length, 1);
	session.togglePause();
	context.currentTime = 20;
	session.togglePause();
	context.currentTime = 22;
	session.update(2);
	assert.equal(session.conductor.songPosition, 1000);
	assert.equal(sources.length, 1);
	context.currentTime = 23;
	session.update(1);
	assert.equal(session.conductor.songPosition, 1000);
	assert.equal(sources.length, 2);
	session.dispose();
});

test("countdown does not consume a negative chart delay", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const timer = new Timer();
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [new Note(0, 0)],
			audioBuffer: { duration: 5 },
			audioStartDelay: -1,
			timer,
			countdown: 3,
		},
	);
	context.currentTime = 3;
	session.update(3);
	timer.update(3);
	assert.equal(session.audioStarted, true);
	assert.equal(session.chartStarted, false);
	context.currentTime = 3.5;
	timer.update(0.5);
	session.togglePause();
	context.currentTime = 10;
	session.togglePause();
	context.currentTime = 13;
	session.update(3);
	timer.update(3);
	assert.equal(session.chartStarted, false);
	context.currentTime = 13.5;
	timer.update(0.5);
	assert.equal(session.chartStarted, true);
	assert.equal(session.conductor.songPosition, 0);
	session.dispose();
});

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

test("multiplayer sessions ignore local pause input", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const session = new PlaySession(
		canvas,
		{ context },
		{ audioBuffer: { duration: 5 }, allowPause: false },
	);
	for (const code of ["KeyP", "Escape"]) {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { code, repeat: false });
		canvas.dispatchEvent(event);
		assert.equal(session.paused, false);
	}
	canvas.dispatchEvent(new Event("blur"));
	assert.equal(session.paused, false);
	session.dispose();
});

test("lane key state follows press, release, and focus loss", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [new Note(0, 1000)],
			audioBuffer: { duration: 5 },
		},
	);
	const key = (type, code) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code, repeat: false });
		canvas.dispatchEvent(event);
	};
	key("keydown", "KeyQ");
	assert.equal(session.heldLanes.has(0), true);
	key("keyup", "KeyQ");
	assert.equal(session.heldLanes.has(0), false);
	key("keydown", "KeyQ");
	canvas.dispatchEvent(new Event("blur"));
	assert.equal(session.heldLanes.has(0), false);
	session.dispose();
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

test("hold key releases and pause use chart time, including end of song", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const note = new Note(0, 1000, 2000);
	const session = new PlaySession(
		canvas,
		{ context },
		{ notes: [note], audioBuffer: { duration: 1 } },
	);
	const key = (type, code, shiftKey = false) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code, repeat: false, shiftKey });
		canvas.dispatchEvent(event);
	};
	context.currentTime = 1;
	key("keydown", "KeyQ");
	key("keydown", "KeyP");
	key("keyup", "KeyQ");
	context.currentTime = 4;
	assert.equal(note.status, "holding");
	key("keydown", "KeyQ");
	key("keydown", "KeyP");
	context.currentTime = 6;
	assert.equal(session.done, false);
	key("keyup", "KeyQ");
	assert.equal(note.status, "hit");
	context.currentTime = 6.3;
	assert.equal(session.done, true);
	session.dispose();
});

test("delayed key events use their timestamp and trigger feedback only on hits", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const hits = [];
	const note = new Note(0, 1000);
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [note],
			audioBuffer: { duration: 5 },
			onHit: (judgement) => hits.push(judgement),
		},
	);
	context.currentTime = 1.2;
	session.update();
	assert.equal(note.status, "pending");
	const event = new Event("keydown", { cancelable: true });
	Object.assign(event, { code: "KeyQ", repeat: false, shiftKey: false });
	Object.defineProperty(event, "timeStamp", { value: performance.now() - 90 });
	canvas.dispatchEvent(event);
	assert.equal(note.status, "hit");
	assert.deepEqual(hits, ["good"]);
	assert.equal(session.recentHits[0].judgement, "good");
	const empty = new Event("keydown", { cancelable: true });
	Object.assign(empty, { code: "KeyW", repeat: false, shiftKey: false });
	canvas.dispatchEvent(empty);
	assert.deepEqual(hits, ["good"]);
	session.dispose();
});

test("a delayed release does not incorrectly hit sustain pieces after release", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const note = new Note(0, 1000, 200);
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [note],
			audioBuffer: { duration: 5 },
		},
	);
	context.currentTime = 1;
	const press = new Event("keydown", { cancelable: true });
	Object.assign(press, { code: "KeyQ", repeat: false, shiftKey: false });
	canvas.dispatchEvent(press);
	context.currentTime = 1.2;
	session.update();
	assert.equal(note.status, "holding");
	const release = new Event("keyup", { cancelable: true });
	Object.assign(release, { code: "KeyQ" });
	Object.defineProperty(release, "timeStamp", {
		value: performance.now() - 90,
	});
	canvas.dispatchEvent(release);
	context.currentTime = 1.5;
	session.update();
	assert.equal(note.status, "missed");
	assert.equal(session.engine.misses, 0);
	assert.equal(session.engine.score, 350);
	session.dispose();
});

test("re-pressing after release cannot recover a hold or score its head again", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const notes = [new Note(0, 1000, 1000), new Note(0, 1800)];
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes,
			audioBuffer: { duration: 5 },
		},
	);
	const key = (type) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code: "KeyQ", repeat: false, shiftKey: false });
		canvas.dispatchEvent(event);
	};
	context.currentTime = 1;
	key("keydown");
	context.currentTime = 1.1;
	key("keyup");
	context.currentTime = 1.2;
	key("keydown");
	assert.equal(notes[0].status, "holding");
	assert.equal(session.engine.score, 350);
	context.currentTime = 1.76;
	key("keyup");
	assert.equal(notes[0].status, "holding");
	context.currentTime = 1.8;
	key("keydown");
	assert.equal(notes[1].status, "hit");
	context.currentTime = 2.25;
	session.update();
	assert.equal(notes[0].status, "missed");
	assert.equal(session.engine.score, 700);
	assert.equal(session.engine.misses, 0);
	assert.equal(session.engine.combo, 2);
	session.dispose();
});

test("session applies early release after pause", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const notes = [new Note(0, 1000, 1000, 1000)];
	const session = new PlaySession(
		canvas,
		{ context },
		{ notes, audioBuffer: { duration: 5 } },
	);
	const key = (type, code, shiftKey = false) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code, repeat: false, shiftKey });
		canvas.dispatchEvent(event);
	};
	context.currentTime = 1;
	key("keydown", "KeyQ");
	assert.equal(session.engine.score, 350);
	key("keydown", "KeyP");
	key("keyup", "KeyQ");
	key("keydown", "KeyP");
	context.currentTime = 1.6;
	session.update();
	assert.equal(session.engine.misses, 0);
	assert.equal(session.engine.health, 100);
	context.currentTime = 2.2;
	session.update();
	assert.equal(notes[0].status, "missed");
	session.dispose();
});

test("missing notes exhausts health and ends the session", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const notes = Array.from(
		{ length: 20 },
		(_, index) => new Note(0, 1000 + index * 100),
	);
	const session = new PlaySession(
		canvas,
		{ context },
		{ notes, audioBuffer: { duration: 30 } },
	);
	context.currentTime = 3.2;
	session.update();
	assert.equal(session.engine.health, 0);
	assert.equal(session.done, true);
	session.dispose();
});
