// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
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
	press("KeyA");
	assert.equal(session.engine.score, 350);
	press("KeyS", true);
	assert.equal(session.engine.score, 350);
	press("KeyP");
	context.currentTime = 5;
	session.update();
	assert.equal(session.conductor.songPosition, 1500);
	assert.equal(session.engine.misses, 0);
	press("KeyP");
	context.currentTime = 5.5;
	press("KeyS");
	assert.equal(session.engine.score, 700);
	assert.equal(sources.length, 2);
	session.dispose();
	context.currentTime = 6;
	press("KeyD");
	assert.equal(session.engine.score, 700);
});
