// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import PlaySession from "../src/game/play/PlaySession.js";

test("pause changes notify presentation immediately, without a frame update", () => {
	const canvas = new EventTarget();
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
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const changes = [];
	const session = new PlaySession(canvas, { context }, (paused) =>
		changes.push(paused),
	);
	const key = () => {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { code: "KeyP", repeat: false });
		canvas.dispatchEvent(event);
	};
	key();
	key();
	assert.deepEqual(changes, [true, false]);
	session.dispose();
});
