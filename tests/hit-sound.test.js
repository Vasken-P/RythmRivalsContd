// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { playHitSound } from "../src/core/audio/HitSound.js";

test("hit feedback plays a short click through the shared output", () => {
	const events = [];
	const param = {
		setValueAtTime: (...args) => events.push(["set", ...args]),
		exponentialRampToValueAtTime: (...args) => events.push(["ramp", ...args]),
	};
	const oscillator = {
		frequency: param,
		connect: (destination) => events.push(["osc-connect", destination]),
		disconnect: () => events.push(["osc-disconnect"]),
		start: (time) => events.push(["start", time]),
		stop: (time) => events.push(["stop", time]),
	};
	const gain = {
		gain: param,
		connect: (destination) => events.push(["gain-connect", destination]),
		disconnect: () => events.push(["gain-disconnect"]),
	};
	const output = {
		context: {
			currentTime: 5,
			createOscillator: () => oscillator,
			createGain: () => gain,
		},
	};
	playHitSound(output, "perfect");
	assert.ok(events.some((event) => event[0] === "set" && event[1] === 1200));
	assert.ok(
		events.some((event) => event[0] === "gain-connect" && event[1] === output),
	);
	assert.ok(events.some((event) => event[0] === "start" && event[1] === 5));
	assert.ok(events.some((event) => event[0] === "stop" && event[1] === 5.04));
	oscillator.onended();
	assert.deepEqual(events.slice(-2), [["osc-disconnect"], ["gain-disconnect"]]);
});
