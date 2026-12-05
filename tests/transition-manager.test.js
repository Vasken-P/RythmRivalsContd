// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import TransitionManager from "../lib/TransitionManager.js";

test("forward and back transitions take their full duration and ignore new requests", () => {
	const changes = [];
	const transitions = new TransitionManager({
		change: (name) => changes.push(name),
	});
	transitions.change("instructions");
	transitions.change("play");
	transitions.update(0.224);
	assert.deepEqual(changes, []);
	transitions.update(0.001);
	assert.deepEqual(changes, ["instructions"]);
	assert.equal(transitions.active, true);
	transitions.update(0.225);
	assert.equal(transitions.active, false);
	transitions.change("title", "back");
	transitions.update(0.2);
	assert.deepEqual(changes, ["instructions", "title"]);
	assert.equal(transitions.active, true);
	transitions.update(0.2);
	assert.equal(transitions.active, false);
});

test("gameplay entry remains blocked for 700 milliseconds", () => {
	const changes = [];
	const transitions = new TransitionManager({
		change: (name) => changes.push(name),
	});
	transitions.change("play", "gameplay");
	transitions.update(0.5);
	assert.deepEqual(changes, ["play"]);
	assert.equal(transitions.active, true);
	transitions.update(0.199);
	assert.equal(transitions.active, true);
	transitions.update(0.001);
	assert.equal(transitions.active, false);
});
